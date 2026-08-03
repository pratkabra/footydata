export type Player = {
  id: number;
  name: string;
  short_name: string | null;
  position: string | null;
  specific_position: string | null;
  jersey_number: number | null;
  date_of_birth: string | null;
  height_cm: number | null;
  weight_kg: number | null;
  preferred_foot: string | null;
  nationality: string | null;
  current_team_id: number | null;
  national_team_id: number | null;
  market_value_eur: number | null;
  contract_until: string | null;
  availability: string | null;
  rating: number | null;
  potential: string | null;
  injury_risk: string | null;
  wage_eur_annual: number | null;
};

export type PlayerWithTeam = Player & { team_name: string | null };

export type MatchStat = {
  id: number;
  player_id: number;
  event_id: number;
  team_id: number | null;
  minutes_played: number | null;
  rating: number | null;
  touches: number | null;
  goals: number | null;
  goal_assist: number | null;
  expected_goals: number | null;
  expected_assists: number | null;
  total_shots: number | null;
  shots_on_target: number | null;
  key_pass: number | null;
  total_pass: number | null;
  accurate_pass: number | null;
  total_cross: number | null;
  accurate_cross: number | null;
  total_contest: number | null;
  won_contest: number | null;
  duel_won: number | null;
  duel_lost: number | null;
  aerial_won: number | null;
  aerial_lost: number | null;
  total_tackle: number | null;
  won_tackle: number | null;
  total_clearance: number | null;
  interception: number | null;
  ball_recovery: number | null;
  big_chance_created: number | null;
  was_fouled: number | null;
  fouls: number | null;
  yellow_card: number | null;
  red_card: number | null;
};

export type SeasonSummary = {
  appearances: number;
  minutes: number;
  goals: number;
  assists: number;
  xg: number;
  xa: number;
  shots: number;
  keyPasses: number;
  passAccuracy: number;
  passesPer90: number;
  dribblesPer90: number;
  tacklesPer90: number;
  shotsPer90: number;
  goalsPer90: number;
  duelsWonPer90: number;
  touchesPer90: number;
  keyPassesPer90: number;
  avgRating: number;
  bigChancesCreated: number;
};

export type RadarPoint = { axis: string; value: number };

export type TrendPoint = {
  label: string;
  rating: number;
  xa: number;
  passAcc: number;
};

export type PlayerDossier = {
  player: PlayerWithTeam;
  summary: SeasonSummary;
  radar: RadarPoint[];
  trend: TrendPoint[];
  percentiles: { metric: string; value: string; rank: number }[];
};
