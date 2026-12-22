import { isScore } from './models.js';

const KEY = 'pitchside-spanish-league-v2';
// Explicit AJAX + Promise, used with async/await by loadLeague.
export function fetchLeagueData() {
  return new Promise((resolve,reject) => {
    window.jQuery.ajax({ url: 'data/league.json', dataType: 'json', timeout: 10000 })
      .done(resolve)
      .fail((_xhr,status) => reject(new Error('მონაცემების ჩატვირთვა ვერ მოხერხდა (' + status + '). გაუშვი პროექტი HTTP სერვერით.')));
  });
}
export function restoreResults(league) {
  const raw = localStorage.getItem(KEY);
  if (!raw) return;
  const records = JSON.parse(raw);
  if (!Array.isArray(records)) throw new Error('შენახული მონაცემები დაზიანებულია.');
  for (const record of records) {
    if (!record || !league.match(record.id) || !isScore(record.homeScore) || !isScore(record.awayScore)) {
      throw new Error('შენახული შედეგი არასწორია.');
    }
  }
  records.forEach(({id,homeScore,awayScore}) => league.setResult(id,homeScore,awayScore));
}
export function saveResults(league) {
  const results = league.played.map(({id,homeScore,awayScore}) => ({id,homeScore,awayScore}));
  localStorage.setItem(KEY,JSON.stringify(results));
}
export function clearResults() { localStorage.removeItem(KEY); }

// Closure: each returned callback has its own private timeout.
export function debounce(callback, delay = 180) {
  let timeout;
  return (...args) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => callback(...args), delay);
  };
}
