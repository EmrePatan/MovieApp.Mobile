/** Notification settings switch for the Sunday-evening recap push. */
const en = {
  title: 'Weekly recap',
  description:
    'A Sunday-evening summary of titles leaving your platforms, new episodes of shows you follow and what you watched. Only sent when there is something to act on.',
};

type WeeklyDigestStrings = typeof en;

const tr: WeeklyDigestStrings = {
  title: 'Haftalık özet',
  description:
    'Pazar akşamı, platformlardan kalkacak yapımları, takip ettiğin dizilerin yeni bölümlerini ve izlediklerini özetler. Yalnızca yapılacak bir şey varsa gönderilir.',
};

const es: WeeklyDigestStrings = {
  title: 'Resumen semanal',
  description:
    'Un resumen el domingo por la tarde con los títulos que salen de tus plataformas, los episodios nuevos de las series que sigues y lo que viste. Solo se envía si hay algo que hacer.',
};

const de: WeeklyDigestStrings = {
  title: 'Wochenübersicht',
  description:
    'Eine Zusammenfassung am Sonntagabend: Titel, die deine Plattformen verlassen, neue Folgen der Serien, denen du folgst, und was du gesehen hast. Wird nur gesendet, wenn es etwas zu tun gibt.',
};

const fr: WeeklyDigestStrings = {
  title: 'Récap de la semaine',
  description:
    'Un résumé le dimanche soir : les titres qui quittent tes plateformes, les nouveaux épisodes des séries que tu suis et ce que tu as regardé. Envoyé seulement s’il y a quelque chose à faire.',
};

const itStrings: WeeklyDigestStrings = {
  title: 'Riepilogo settimanale',
  description:
    'Un riepilogo la domenica sera: titoli che lasciano le tue piattaforme, nuovi episodi delle serie che segui e cosa hai guardato. Inviato solo se c’è qualcosa da fare.',
};

const pt: WeeklyDigestStrings = {
  title: 'Resumo semanal',
  description:
    'Um resumo no domingo à noite com os títulos que saem das suas plataformas, os novos episódios das séries que você segue e o que você assistiu. Enviado só quando há algo a fazer.',
};

export const weeklyDigestStrings = { en, tr, es, de, fr, it: itStrings, pt };
