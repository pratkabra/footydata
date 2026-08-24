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

export type PositionGroup = "GK" | "DEF" | "MID" | "FWD";

/** Comparison buckets: keepers vs keepers, defenders vs defenders, midfield+attack together. */
export type CompareGroup = "GK" | "DEF" | "ATTACK";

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
  total_long_balls: number | null;
  accurate_long_balls: number | null;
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
  blocked_scoring_attempt: number | null;
  outfielder_block: number | null;
  last_man_tackle: number | null;
  clearance_off_line: number | null;
  challenge_lost: number | null;
  error_lead_to_a_goal: number | null;
  error_lead_to_a_shot: number | null;
  saves: number | null;
  goals_conceded: number | null;
  punches: number | null;
  high_claims: number | null;
  good_high_claim: number | null;
  accurate_keeper_sweeper: number | null;
  total_keeper_sweeper: number | null;
  goals_prevented: number | null;
  keeper_save_value: number | null;
  saved_shots_from_inside_the_box: number | null;
  progressive_ball_carries_count: number | null;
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
  assistsPer90: number;
  xgPer90: number;
  xaPer90: number;
  duelsWonPer90: number;
  touchesPer90: number;
  keyPassesPer90: number;
  avgRating: number;
  bigChancesCreated: number;
  // defensive
  aerialsWonPer90: number;
  clearancesPer90: number;
  interceptionsPer90: number;
  blocksPer90: number;
  recoveriesPer90: number;
  errorsLeadToGoal: number;
  progCarriesPer90: number;
  // goalkeeping
  saves: number;
  savesPer90: number;
  goalsConceded: number;
  concededPer90: number;
  savePct: number;
  goalsPrevented: number;
  goalsPreventedPer90: number;
  cleanSheets: number;
  longBallAccuracy: number;
  longBallsPer90: number;
  highClaimsPer90: number;
  sweeperPer90: number;
};

export type RadarPoint = { axis: string; value: number };

export type TrendPoint = {
  label: string;
  rating: number;
  a: number;
  b: number;
};

export type PercentileRow = { metric: string; value: string; rank: number };

export type PlayerDossier = {
  player: PlayerWithTeam;
  positionGroup: PositionGroup;
  summary: SeasonSummary;
  radar: RadarPoint[];
  trend: TrendPoint[];
  percentiles: PercentileRow[];
};

export type FormGridEntry = {
  eventId: number;
  date: string;
  opponent: string;
  home: boolean;
  scoreFor: number | null;
  scoreAgainst: number | null;
  result: "W" | "D" | "L" | null;
  minutes: number;
  rating: number | null;
};

export type FormMatchDetail = FormGridEntry & {
  round: number | null;
  stat: MatchStat;
};

export type PlayerForm = {
  player: PlayerWithTeam;
  positionGroup: PositionGroup;
  /** Oldest → newest, for the season form grid. */
  grid: FormGridEntry[];
  /** Newest first, full stat lines for the detail cards. */
  recent: FormMatchDetail[];
};
