// Κοινά των ανεβασμάτων φωτογραφίας στον server.
export const PHOTO_BUCKET = 'chat-files';
export const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

// Ο τύπος κρίνεται από τα πρώτα bytes του αρχείου, όχι από ό,τι δηλώνει ο browser.
export const isJpeg = (bytes: Uint8Array) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
