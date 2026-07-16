import SKILLS_DATA from "../data/skills.json";

export const SKILLS = SKILLS_DATA as readonly string[];
export type Skill = (typeof SKILLS)[number];
export const SKILL_OPTIONS = SKILLS.map((s) => ({ label: s, value: s }));
