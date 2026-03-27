import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import enRes from "./en.json";
import viRes from "./vi.json";

i18n
    .use(initReactI18next)
    .init({
        resources: {
            en: { translation: enRes },
            vi: { translation: viRes }
        },
        lng: 'vi', // Ngôn ngữ khởi tạo
        fallbackLng: 'en',
        interpolation: {
            escapeValue: false
        }
    });

export default i18n;