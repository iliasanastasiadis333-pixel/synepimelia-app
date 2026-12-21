import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { notify } from '@/lib/notify';
import { blockedReason } from '@/lib/serverChat';
import { analyzeTone, needsToneCheck, type ToneAnalysisResult } from '@/lib/tone-analyzer';

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

// Type definitions
interface MessageInsertPayload {
  case_id: string;
  content: string;
  force_send?: boolean; // Allow sending despite negative tone (ALWAYS re-analyze server-side)
}

interface MessageRecord {
  id: string;
  case_id: string;
  sender_id: string;
  content: string;
  flag_tone: boolean | null;
  read_at: string | null;
  created_at: string;
}

// Main API handler
export async function POST(request: NextRequest) {
  try {
    // 1. Get and verify authentication
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Missing or invalid authorization header' },
        { status: 401 }
      );
    }

    const token = authHeader.substring(7);

    // Verify token with Supabase
    const { data: userData, error: authError } = await supabase.auth.getUser(token);
    if (authError || !userData.user) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const userId = userData.user.id;

    // 2. Parse and validate request body
    const body: MessageInsertPayload = await request.json();
    const { case_id, content, force_send = false } = body;

    if (!case_id || !content) {
      return NextResponse.json(
        { error: 'Missing required fields: case_id, content' },
        { status: 400 }
      );
    }

    if (typeof content !== 'string' || content.trim().length === 0) {
      return NextResponse.json(
        { error: 'Content must be a non-empty string' },
        { status: 400 }
      );
    }

    if (content.length > 5000) {
      return NextResponse.json(
        { error: 'Message content exceeds 5000 character limit' },
        { status: 400 }
      );
    }

    // 3. Ο αποστολέας είναι ο συνδεδεμένος χρήστης (τα parent1_id/parent2_id είναι τα auth user ids)
    const senderId = userId;

    // Verify sender is participant in the case
    const { data: caseData, error: caseError } = await supabase
      .from('cases')
      .select('id, parent1_id, parent2_id')
      .eq('id', case_id)
      .or(
        `parent1_id.eq.${senderId},parent2_id.eq.${senderId},lawyer_id.eq.${senderId},mediator_id.eq.${senderId}`
      )
      .single();

    if (caseError || !caseData) {
      return NextResponse.json(
        { error: 'You are not authorized to send messages to this case' },
        { status: 403 }
      );
    }

    const blocked = await blockedReason(case_id, senderId);
    if (blocked) return NextResponse.json({ error: blocked }, { status: 403 });

    // 4. Analyze tone with Claude API
    // ALWAYS perform server-side analysis - NEVER trust client-provided tone data
    // This prevents users from spoofing analysis results
    // Ο έλεγχος τόνου ανοίγει μόνος του όταν υπάρχει το ANTHROPIC_API_KEY στο Vercel.
    // Αν αποτύχει ή αργήσει (π.χ. τελείωσε η πίστωση), το μήνυμα στέλνεται κανονικά:
    // η επικοινωνία των γονιών δεν πρέπει να χάνεται εξαιτίας του ελέγχου.
    const TONE_CHECK_ENABLED = !!process.env.ANTHROPIC_API_KEY;

    let toneAnalysis: ToneAnalysisResult | null = null;
    if (TONE_CHECK_ENABLED && needsToneCheck(content)) {
      try {
        toneAnalysis = await analyzeTone(content);
      } catch (error) {
        console.error('Tone analysis error (message sent without it):', error);
        toneAnalysis = null;
      }
    }

    // 5. Check if tone is acceptable or force_send is enabled
    const isNegativeTone =
      toneAnalysis !== null &&
      (toneAnalysis.tone === 'negative' || toneAnalysis.tone === 'concerning');

    if (toneAnalysis && isNegativeTone && !force_send) {
      // Reject message and suggest alternative
      return NextResponse.json(
        {
          error: 'Message tone not suitable for storage',
          tone: toneAnalysis.tone,
          score: toneAnalysis.score,
          flags: toneAnalysis.flags,
          suggested_alternative: toneAnalysis.suggested_alternative,
          can_force_send: true, // Inform client they can retry with force_send=true
        },
        { status: 422 }
      );
    }

    // 6. Store message in database
    // Note: flag_tone is a boolean column: true when the message was force-sent despite a negative tone
    // This creates an official record of the tone for court proceedings
    const { data: storedMessage, error: insertError } = await supabase
      .from('messages')
      .insert({
        case_id,
        sender_id: senderId,
        content: content.trim(),
        flag_tone: toneAnalysis ? isNegativeTone : null,
      })
      .select()
      .single();

    if (insertError) {
      console.error('Database insert error:', insertError);
      return NextResponse.json(
        { error: 'Failed to store message' },
        { status: 500 }
      );
    }

    // Ειδοποίηση όπως στις άλλες εφαρμογές: τίτλος το όνομα του αποστολέα, κείμενο το μήνυμα (έως 140 χαρακτήρες).
    const sender = await supabase.from('profiles').select('full_name').eq('user_id', senderId).maybeSingle();
    const text = content.trim();
    notify(
      caseData.parent1_id === senderId ? caseData.parent2_id : caseData.parent1_id,
      text.length > 140 ? `${text.slice(0, 139)}…` : text,
      sender.data?.full_name || 'Νέο μήνυμα'
    );

    // 7. Return success response
    return NextResponse.json(
      {
        success: true,
        message: storedMessage as MessageRecord,
        tone_analysis: toneAnalysis
          ? {
              tone: toneAnalysis.tone,
              score: toneAnalysis.score,
              flags: toneAnalysis.flags,
            }
          : null,
        // Notify if message was sent with force_send override
        force_sent: force_send && isNegativeTone,
        warning: force_send && isNegativeTone
          ? 'Το μήνυμα στάλθηκε με επισήμανση τόνου και θα φαίνεται έτσι στο ιστορικό.'
          : undefined,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('API error:', error);

    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: 'Invalid JSON in request body' },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
