// Text of one follow-up sub-task (PRD §5.5 «sub-tugas Jira dengan teks sedia») in the caller's language, from locales/.
import en from '../locales/en.json' with { type: 'json' };
import ms from '../locales/ms.json' with { type: 'json' };
import type { FollowUp } from '../engine/index.js';
import type { TaskText } from './shipment-api.js';
import { reasonText } from './rovo/text.js';

type Strings = typeof en;
const catalogues: Record<string, Strings> = { en, ms };
const fill = (t: string, p: Readonly<Record<string, string | number>>) => t.replace(/\{(\w+)\}/g, (m, k: string) => (k in p ? String(p[k]) : m));

/** Every language a follow-up sub-task can be written in (an existing sub-task in any of them is not created again). */
export const TASK_LOCALES: readonly string[] = Object.keys(catalogues);

export function stringsFor(locale: string | null): Strings {
  return catalogues[(locale ?? 'en').slice(0, 2).toLowerCase()] ?? en;
}

export function taskText(task: FollowUp, locale: string | null): TaskText {
  const s = stringsFor(locale);
  const t = s.panel.task;
  const checks = s.checks as unknown as Record<string, { title?: string; [k: string]: unknown }>;
  const summary =
    task.code === 'check' && task.check
      ? fill(t.summary.check, { check: task.check, title: checks[task.check]?.title ?? '' })
      : fill(t.summary[task.code as Exclude<FollowUp['code'], 'check'>], {});
  const lines = [fill(t.who, { actor: s.panel.actor[task.actor] })];
  if (task.plots.length > 0) {
    lines.push(t.plots, ...task.plots.map((p) => `- ${p}`));
    if (task.more > 0) lines.push(fill(t.more, { count: task.more }));
  }
  const fix = task.code === 'check' ? reasonText(s, task).fix : t.fix[task.code];
  if (fix) lines.push(fill(t.howTo, { fix }));
  lines.push(t.footer);
  return { summary: summary.replace(/\s+/g, ' ').trim().slice(0, 250), lines };
}
