import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

// Traductions
import translationFR from './locales/fr.json';
import translationAR from './locales/ar.json';

// Les ressources de traduction
const resources = {
  fr: {
    translation: translationFR
  },
  ar: {
    translation: translationAR
  }
};

i18n
  .use(initReactI18next)
  .init({
    resources,
    lng: localStorage.getItem('language') || 'fr',
    fallbackLng: 'fr',
    interpolation: {
      escapeValue: false // Non échappement des valeurs à traduire
    },
    react: {
      useSuspense: false
    }
  });

// Sens d'écriture : l'arabe s'affiche de droite à gauche.
const applyDirection = (lng) => {
  const lang = (lng || 'fr').slice(0, 2);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
};
applyDirection(i18n.language);
i18n.on('languageChanged', applyDirection);

export default i18n;
