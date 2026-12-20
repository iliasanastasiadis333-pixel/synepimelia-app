package com.synepimelia.app;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// Η σελίδα το καλεί (lib/boot.ts) όταν έχει φορτώσει, για να φύγουν τα χρώματα του ανοίγματος.
@CapacitorPlugin(name = "Boot")
public class BootPlugin extends Plugin {

    @PluginMethod
    public void done(PluginCall call) {
        MainActivity activity = (MainActivity) getActivity();
        activity.runOnUiThread(activity::endBootColors);
        call.resolve();
    }
}
