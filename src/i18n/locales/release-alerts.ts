/** Per-type switches under the release alerts switch. */
const en = {
  episode: { title: 'New episodes', description: 'Episodes of shows you follow.' },
  season: { title: 'Seasons', description: 'A new season starts or gets its date.' },
  movieRelease: { title: 'Movie releases', description: 'A followed movie is out or in theaters.' },
  digital: { title: 'Digital releases', description: 'A followed movie arrives on digital.' },
  trailer: { title: 'Trailers', description: 'A new official trailer.' },
  dateChange: { title: 'Date changes', description: 'A movie release date moves.' },
};

type ReleaseAlertStrings = typeof en;

const tr: ReleaseAlertStrings = {
  episode: { title: 'Yeni bölümler', description: 'Takip ettiğin dizilerin bölümleri.' },
  season: { title: 'Sezonlar', description: 'Yeni sezon başladığında veya tarihi açıklandığında.' },
  movieRelease: { title: 'Film çıkışları', description: 'Takip ettiğin film çıktığında veya sinemaya geldiğinde.' },
  digital: { title: 'Dijital çıkışlar', description: 'Takip ettiğin film dijitale geldiğinde.' },
  trailer: { title: 'Fragmanlar', description: 'Yeni resmi fragman yayınlandığında.' },
  dateChange: { title: 'Tarih değişiklikleri', description: 'Bir filmin çıkış tarihi değiştiğinde.' },
};

const es: ReleaseAlertStrings = {
  episode: { title: 'Episodios nuevos', description: 'Episodios de las series que sigues.' },
  season: { title: 'Temporadas', description: 'Empieza una temporada o se anuncia su fecha.' },
  movieRelease: { title: 'Estrenos de películas', description: 'Una película que sigues se estrena o llega al cine.' },
  digital: { title: 'Estrenos digitales', description: 'Una película que sigues llega a digital.' },
  trailer: { title: 'Tráileres', description: 'Un nuevo tráiler oficial.' },
  dateChange: { title: 'Cambios de fecha', description: 'Cambia la fecha de estreno de una película.' },
};

const de: ReleaseAlertStrings = {
  episode: { title: 'Neue Folgen', description: 'Folgen der Serien, denen du folgst.' },
  season: { title: 'Staffeln', description: 'Eine Staffel startet oder bekommt ihren Termin.' },
  movieRelease: { title: 'Filmstarts', description: 'Ein Film, dem du folgst, erscheint oder startet im Kino.' },
  digital: { title: 'Digitale Veröffentlichungen', description: 'Ein Film, dem du folgst, erscheint digital.' },
  trailer: { title: 'Trailer', description: 'Ein neuer offizieller Trailer.' },
  dateChange: { title: 'Terminänderungen', description: 'Der Starttermin eines Films verschiebt sich.' },
};

const fr: ReleaseAlertStrings = {
  episode: { title: 'Nouveaux épisodes', description: 'Les épisodes des séries que tu suis.' },
  season: { title: 'Saisons', description: 'Une saison commence ou sa date est annoncée.' },
  movieRelease: { title: 'Sorties de films', description: 'Un film que tu suis sort ou arrive au cinéma.' },
  digital: { title: 'Sorties numériques', description: 'Un film que tu suis arrive en numérique.' },
  trailer: { title: 'Bandes-annonces', description: 'Une nouvelle bande-annonce officielle.' },
  dateChange: { title: 'Changements de date', description: 'La date de sortie d’un film change.' },
};

const itStrings: ReleaseAlertStrings = {
  episode: { title: 'Nuovi episodi', description: 'Episodi delle serie che segui.' },
  season: { title: 'Stagioni', description: 'Inizia una stagione o viene annunciata la data.' },
  movieRelease: { title: 'Uscite al cinema e film', description: 'Un film che segui esce o arriva al cinema.' },
  digital: { title: 'Uscite digitali', description: 'Un film che segui arriva in digitale.' },
  trailer: { title: 'Trailer', description: 'Un nuovo trailer ufficiale.' },
  dateChange: { title: 'Cambi di data', description: 'La data di uscita di un film cambia.' },
};

const pt: ReleaseAlertStrings = {
  episode: { title: 'Novos episódios', description: 'Episódios das séries que você segue.' },
  season: { title: 'Temporadas', description: 'Uma temporada começa ou ganha data.' },
  movieRelease: { title: 'Lançamentos de filmes', description: 'Um filme que você segue estreia ou chega aos cinemas.' },
  digital: { title: 'Lançamentos digitais', description: 'Um filme que você segue chega ao digital.' },
  trailer: { title: 'Trailers', description: 'Um novo trailer oficial.' },
  dateChange: { title: 'Mudanças de data', description: 'A data de lançamento de um filme muda.' },
};

export const releaseAlertStrings = { en, tr, es, de, fr, it: itStrings, pt };
