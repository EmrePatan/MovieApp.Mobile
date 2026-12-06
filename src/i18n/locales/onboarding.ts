/** New-account onboarding flow: platforms, then rate a few films or import a library. */
const en = {
  stepOf: 'Step {{step}} of {{total}}',
  skipAll: 'Skip all',
  skip: 'Skip',
  continue: 'Continue',
  back: 'Back',
  platforms: {
    title: 'Which services do you have?',
    body: 'Pick your streaming platforms in {{region}}. We will show where to watch and tell you when a title on your list arrives on them.',
    none: 'I have none of these',
    more: 'Show more services',
  },
  taste: {
    title: 'Tell us what you like',
    body: 'A few ratings are enough to fill your home screen with picks made for you.',
    rateTitle: 'Rate {{target}} films',
    rateBody: 'Quick: popular films, rate only the ones you have seen.',
    importTitle: 'Bring my history',
    importBody: 'Import ratings and lists from IMDb, Letterboxd, Netflix, TV Time or Trakt.',
    later: 'Maybe later',
  },
  rate: {
    title: 'Rate films you have seen',
    body: 'Skip the ones you have not watched. Your picks start after {{min}} ratings.',
    count: '{{rated}} / {{target}} rated',
    done: 'Done',
    more: 'Show more films',
    error: 'Films could not be loaded.',
  },
};

type OnboardingStrings = typeof en;

const tr: OnboardingStrings = {
  stepOf: 'Adım {{step}} / {{total}}',
  skipAll: 'Hepsini geç',
  skip: 'Geç',
  continue: 'Devam',
  back: 'Geri',
  platforms: {
    title: 'Hangi platformlar sende var?',
    body: '{{region}} için abone olduğun platformları seç. Nerede izleyebileceğini gösterir, listendeki bir yapım bu platformlara gelince haber veririz.',
    none: 'Hiçbiri bende yok',
    more: 'Devamını gör',
  },
  taste: {
    title: 'Neleri sevdiğini anlat',
    body: 'Birkaç puan, ana ekranını sana özel önerilerle doldurmaya yeter.',
    rateTitle: '{{target}} film puanla',
    rateBody: 'Hızlı: popüler filmler, yalnız izlediklerini puanla.',
    importTitle: 'Geçmişimi getir',
    importBody: 'IMDb, Letterboxd, Netflix, TV Time veya Trakt’tan puanlarını ve listelerini aktar.',
    later: 'Sonra',
  },
  rate: {
    title: 'İzlediğin filmleri puanla',
    body: 'İzlemediklerini geç. Öneriler {{min}} puandan sonra başlar.',
    count: '{{rated}} / {{target}} puanlandı',
    done: 'Bitti',
    more: 'Daha fazla film göster',
    error: 'Filmler yüklenemedi.',
  },
};

const es: OnboardingStrings = {
  stepOf: 'Paso {{step}} de {{total}}',
  skipAll: 'Omitir todo',
  skip: 'Omitir',
  continue: 'Continuar',
  back: 'Atrás',
  platforms: {
    title: '¿Qué servicios tienes?',
    body: 'Elige tus plataformas de streaming en {{region}}. Te mostraremos dónde ver y te avisaremos cuando un título de tu lista llegue a ellas.',
    none: 'No tengo ninguno',
    more: 'Ver más servicios',
  },
  taste: {
    title: 'Cuéntanos qué te gusta',
    body: 'Unas pocas valoraciones bastan para llenar tu inicio con recomendaciones para ti.',
    rateTitle: 'Valora {{target}} películas',
    rateBody: 'Rápido: películas populares, valora solo las que has visto.',
    importTitle: 'Traer mi historial',
    importBody: 'Importa valoraciones y listas de IMDb, Letterboxd, Netflix, TV Time o Trakt.',
    later: 'Más tarde',
  },
  rate: {
    title: 'Valora las películas que has visto',
    body: 'Omite las que no has visto. Tus recomendaciones empiezan tras {{min}} valoraciones.',
    count: '{{rated}} / {{target}} valoradas',
    done: 'Listo',
    more: 'Mostrar más películas',
    error: 'No se pudieron cargar las películas.',
  },
};

const de: OnboardingStrings = {
  stepOf: 'Schritt {{step}} von {{total}}',
  skipAll: 'Alles überspringen',
  skip: 'Überspringen',
  continue: 'Weiter',
  back: 'Zurück',
  platforms: {
    title: 'Welche Dienste hast du?',
    body: 'Wähle deine Streaming-Plattformen in {{region}}. Wir zeigen dir, wo du schauen kannst, und melden uns, wenn ein Titel deiner Liste dort erscheint.',
    none: 'Ich habe keinen davon',
    more: 'Mehr Dienste anzeigen',
  },
  taste: {
    title: 'Erzähl uns, was dir gefällt',
    body: 'Ein paar Bewertungen reichen, damit deine Startseite Empfehlungen für dich zeigt.',
    rateTitle: '{{target}} Filme bewerten',
    rateBody: 'Schnell: beliebte Filme, bewerte nur die, die du gesehen hast.',
    importTitle: 'Meinen Verlauf holen',
    importBody: 'Importiere Bewertungen und Listen aus IMDb, Letterboxd, Netflix, TV Time oder Trakt.',
    later: 'Später',
  },
  rate: {
    title: 'Bewerte Filme, die du gesehen hast',
    body: 'Überspringe die, die du nicht kennst. Empfehlungen starten nach {{min}} Bewertungen.',
    count: '{{rated}} / {{target}} bewertet',
    done: 'Fertig',
    more: 'Mehr Filme zeigen',
    error: 'Filme konnten nicht geladen werden.',
  },
};

const fr: OnboardingStrings = {
  stepOf: 'Étape {{step}} sur {{total}}',
  skipAll: 'Tout passer',
  skip: 'Passer',
  continue: 'Continuer',
  back: 'Retour',
  platforms: {
    title: 'Quels services as-tu ?',
    body: 'Choisis tes plateformes de streaming en {{region}}. Nous te montrerons où regarder et te préviendrons quand un titre de ta liste y arrive.',
    none: 'Je n’en ai aucun',
    more: 'Voir plus de services',
  },
  taste: {
    title: 'Dis-nous ce que tu aimes',
    body: 'Quelques notes suffisent pour remplir ton accueil de suggestions faites pour toi.',
    rateTitle: 'Noter {{target}} films',
    rateBody: 'Rapide : des films populaires, note seulement ceux que tu as vus.',
    importTitle: 'Récupérer mon historique',
    importBody: 'Importe tes notes et listes depuis IMDb, Letterboxd, Netflix, TV Time ou Trakt.',
    later: 'Plus tard',
  },
  rate: {
    title: 'Note les films que tu as vus',
    body: 'Passe ceux que tu n’as pas vus. Tes suggestions démarrent après {{min}} notes.',
    count: '{{rated}} / {{target}} notés',
    done: 'Terminé',
    more: 'Afficher plus de films',
    error: 'Impossible de charger les films.',
  },
};

const itStrings: OnboardingStrings = {
  stepOf: 'Passo {{step}} di {{total}}',
  skipAll: 'Salta tutto',
  skip: 'Salta',
  continue: 'Continua',
  back: 'Indietro',
  platforms: {
    title: 'Quali servizi hai?',
    body: 'Scegli le tue piattaforme di streaming in {{region}}. Ti mostreremo dove guardare e ti avviseremo quando un titolo della tua lista arriva lì.',
    none: 'Non ne ho nessuno',
    more: 'Mostra altri servizi',
  },
  taste: {
    title: 'Dicci cosa ti piace',
    body: 'Bastano pochi voti per riempire la tua home di consigli pensati per te.',
    rateTitle: 'Vota {{target}} film',
    rateBody: 'Veloce: film popolari, vota solo quelli che hai visto.',
    importTitle: 'Porta la mia cronologia',
    importBody: 'Importa voti e liste da IMDb, Letterboxd, Netflix, TV Time o Trakt.',
    later: 'Più tardi',
  },
  rate: {
    title: 'Vota i film che hai visto',
    body: 'Salta quelli che non hai visto. I consigli partono dopo {{min}} voti.',
    count: '{{rated}} / {{target}} votati',
    done: 'Fatto',
    more: 'Mostra altri film',
    error: 'Impossibile caricare i film.',
  },
};

const pt: OnboardingStrings = {
  stepOf: 'Passo {{step}} de {{total}}',
  skipAll: 'Pular tudo',
  skip: 'Pular',
  continue: 'Continuar',
  back: 'Voltar',
  platforms: {
    title: 'Quais serviços você tem?',
    body: 'Escolha suas plataformas de streaming em {{region}}. Mostraremos onde assistir e avisaremos quando um título da sua lista chegar a elas.',
    none: 'Não tenho nenhum',
    more: 'Ver mais serviços',
  },
  taste: {
    title: 'Conte o que você gosta',
    body: 'Algumas avaliações bastam para encher seu início com sugestões feitas para você.',
    rateTitle: 'Avaliar {{target}} filmes',
    rateBody: 'Rápido: filmes populares, avalie só os que você viu.',
    importTitle: 'Trazer meu histórico',
    importBody: 'Importe avaliações e listas do IMDb, Letterboxd, Netflix, TV Time ou Trakt.',
    later: 'Mais tarde',
  },
  rate: {
    title: 'Avalie os filmes que você viu',
    body: 'Pule os que não viu. Suas sugestões começam após {{min}} avaliações.',
    count: '{{rated}} / {{target}} avaliados',
    done: 'Pronto',
    more: 'Mostrar mais filmes',
    error: 'Não foi possível carregar os filmes.',
  },
};

export const onboardingStrings = { en, tr, es, de, fr, it: itStrings, pt };
