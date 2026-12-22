// Domain models: keep football rules independent of the DOM.
export class Person {
  constructor({ id, name, age }) {
    this.id = id;
    this.name = name;
    this.age = age;
  }
}
export class Player extends Person {
  constructor(data) {
    super(data);
    this.teamId = data.teamId;
    this.position = data.position;
    this.number = data.number;
  }
  get displayName() { return this.name; }
}
export class Team {
  constructor(data) { Object.assign(this, data); }
  get initials() { return this.short; }
}
export const isScore = value => typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 30;
export const scoreError = value => {
  if (String(value).trim() === '') return 'შეიყვანე გოლი';
  return isScore(Number(value)) ? '' : 'მთელი რიცხვი 0–30';
};
export class Match {
  constructor(data) { Object.assign(this, data); }
  get played() { return isScore(this.homeScore) && isScore(this.awayScore); }
  get goals() { return this.played ? this.homeScore + this.awayScore : 0; }
  get winnerId() {
    if (!this.played || this.homeScore === this.awayScore) return null;
    return this.homeScore > this.awayScore ? this.homeId : this.awayId;
  }
  setResult(home, away) {
    if (!isScore(home) || !isScore(away)) throw new Error('ანგარიში უნდა იყოს მთელი რიცხვი 0-დან 30-მდე.');
    this.homeScore = home;
    this.awayScore = away;
    return this;
  }
}
export class League {
  constructor(data) {
    this.teams = data.teams.map(team => new Team(team));
    this.players = data.players.map(player => new Player(player));
    this.matches = data.matches.map(match => new Match(match));
    const ids = new Set(this.teams.map(t => t.id));
    if (!ids.size || ids.size !== this.teams.length ||
        new Set(this.matches.map(m => m.id)).size !== this.matches.length ||
        this.matches.some(m => !ids.has(m.homeId) || !ids.has(m.awayId) || m.homeId === m.awayId ||
          (!m.played && (m.homeScore !== null || m.awayScore !== null))) ||
        this.players.some(p => !ids.has(p.teamId))) {
      throw new Error('JSON შეიცავს არასწორ მონაცემებს.');
    }
  }
  team(id) { return this.teams.find(team => team.id === id); }
  match(id) { return this.matches.find(match => match.id === id); }
  playersFor(id) { return this.players.filter(player => player.teamId === id); }
  get played() { return this.matches.filter(match => match.played); }
  get upcoming() { return this.matches.filter(match => !match.played); }
  // Recompute from match history, rather than adding points to old standings.
  // Editing a result therefore cannot double-count a match.
  standings() {
    const rows = this.teams.map(team => ({
      team, played: 0, won: 0, drawn: 0, lost: 0, gf: 0, ga: 0, gd: 0, points: 0, form: []
    }));
    const byId = new Map(rows.map(row => [row.team.id, row]));
    for (const match of this.played) {
      const home = byId.get(match.homeId), away = byId.get(match.awayId);
      home.played++; away.played++;
      home.gf += match.homeScore; home.ga += match.awayScore;
      away.gf += match.awayScore; away.ga += match.homeScore;
      if (match.homeScore > match.awayScore) {
        home.won++; away.lost++; home.points += 3; home.form.push('W'); away.form.push('L');
      } else if (match.homeScore < match.awayScore) {
        away.won++; home.lost++; away.points += 3; away.form.push('W'); home.form.push('L');
      } else {
        home.drawn++; away.drawn++; home.points++; away.points++; home.form.push('D'); away.form.push('D');
      }
    }
    rows.forEach(row => { row.gd = row.gf - row.ga; row.form = row.form.slice(-5); });
    return rows.sort((a,b) => b.points-a.points || b.gd-a.gd || b.gf-a.gf || a.team.name.localeCompare(b.team.name,'ka'))
      .map((row,index) => ({ ...row, rank: index+1 }));
  }
  stats() {
    const played = this.played;
    const goals = played.reduce((total,match) => total + match.goals,0);
    const homeWins = played.filter(m => m.homeScore > m.awayScore).length;
    const awayWins = played.filter(m => m.homeScore < m.awayScore).length;
    const draws = played.length - homeWins - awayWins;
    return { played: played.length, total: this.matches.length, goals, avg: played.length ? (goals/played.length).toFixed(2) : '0.00',
      homeWins, awayWins, draws, cleanSheets: played.reduce((n,m) => n + Number(m.homeScore===0) + Number(m.awayScore===0),0) };
  }
  setResult(matchId, home, away) {
    const match = this.match(matchId);
    if (!match) throw new Error('მატჩი ვერ მოიძებნა.');
    return match.setResult(home,away);
  }
}
