export interface Note {
    id: string;
    title: string;
    date: string;
    transcript: string;
    summary: string;
    translations?: {
        en: string;
        id: string;
        zh: string;
    };
    audioBase64: string;
}
