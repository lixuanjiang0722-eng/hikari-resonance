export interface Character {
  id: string;
  name: string;
  display_name: string;
  description: string;
  created_at: string;
}

export interface RuntimeFoundation {
  character: Character;
  app_version: string;
  database_status: "READY";
  character_count: number;
}
