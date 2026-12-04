'use client';

// src/app/insights/page.tsx
// Master page — owns the global filter state and the grouped widget grid.
// To add a new widget: import it and add one entry to a sub-group in GROUPS.
// A group with no widgets yet is left out of GROUPS (planned groups are listed below).

import React, { useState, useEffect } from 'react';
import { GlobalFilter, WidgetProps, WidgetSize } from './_lib/types';
import { defaultPeriodFrom, defaultPeriodTo } from './_lib/date-helpers';
import { GlobalFilterBar } from './_components/GlobalFilterBar';
import { WidgetGroup, WidgetSubgroupLabel } from './_components/WidgetGroup';
import { SleepWidget } from './_widgets/SleepWidget';
import { InteractionsWidget } from './_widgets/InteractionsWidget';
import { DrinkingWidget } from './_widgets/DrinkingWidget';
import { DietWidget } from './_widgets/DietWidget';
import { WeightWidget } from './_widgets/WeightWidget';
import { ExerciseWidget } from './_widgets/ExerciseWidget';
import { BowelWidget } from './_widgets/BowelWidget';
import { JourneysWidget } from './_widgets/JourneysWidget';
import { TimeUseWidget } from './_widgets/TimeUseWidget';
import { HowOftenWidget } from './_widgets/HowOftenWidget';
import { SinceThenWidget } from './_widgets/SinceThenWidget';

import { NamesProvider } from './_lib/names';
// ── Widget registry ───────────────────────────────────────────────────────────

interface WidgetConfig {
  id: string;
  label: string;   // shown in the folded group header; keep it the same as the card title
  size: WidgetSize;
  component: React.ComponentType<WidgetProps>;
}

/** A widget still to be built (Hyoje, 29 Nov: so none is forgotten) — a slim card. */
interface PlaceholderConfig {
  id: string;
  label: string;
  placeholder: true;
}

type Entry = WidgetConfig | PlaceholderConfig;
const isPlaceholder = (w: Entry): w is PlaceholderConfig => 'placeholder' in w;
const soon = (id: string, label: string): PlaceholderConfig => ({ id, label, placeholder: true });

interface SubgroupConfig {
  label?: string;  // omit for a group without sub-groups
  widgets: Entry[];
}

interface GroupConfig {
  id: string;      // stored in localStorage; don't rename casually
  title: string;
  subgroups: SubgroupConfig[];
}

// Planned widgets show as slim placeholder cards (29 Nov). Still only in this note:
//   Financial Status (Interest, Real-estate tax, Income, Income tax) — the group is there, empty
//   Everyday Life (Fuel, Purchases)
const GROUPS: GroupConfig[] = [
  {
    id: 'health',
    title: 'Health',
    subgroups: [
      {
        label: 'Inputs',
        widgets: [
          { id: 'diet',     label: 'Diet',     size: 'md', component: DietWidget },
          { id: 'drinking', label: 'Drinking', size: 'md', component: DrinkingWidget },
          { id: 'exercise', label: 'Exercise', size: 'md', component: ExerciseWidget },
        ],
      },
      {
        label: 'Outcomes',
        widgets: [
          { id: 'sleep',  label: 'Sleep',          size: 'md', component: SleepWidget },
          { id: 'weight', label: 'Weight',         size: 'md', component: WeightWidget },
          { id: 'bowel',  label: 'Bowel Movement', size: 'md', component: BowelWidget },
        ],
      },
    ],
  },
  {
    id: 'places-travel',
    title: 'Places & Travel',
    subgroups: [
      {
        widgets: [
          { id: 'journeys', label: 'Journeys', size: 'md', component: JourneysWidget },
          soon('place', 'Place'),
          soon('travel', 'Travel & Business Trip'),
        ],
      },
    ],
  },
  {
    // id kept as 'time-use' so the saved fold state still applies (renamed 28 Nov:
    // Time Use, How Often and Since Then sit together).
    id: 'time-use',
    title: 'Time & Habits',
    subgroups: [
      {
        widgets: [
          { id: 'time-use', label: 'Time Use', size: 'md', component: TimeUseWidget },
          { id: 'how-often', label: 'How Often', size: 'md', component: HowOftenWidget },
          { id: 'since-then', label: 'Since Then', size: 'md', component: SinceThenWidget },
          // Moved from Work & Social (29 Nov), which had nothing else.
          { id: 'interactions', label: 'Interactions', size: 'md', component: InteractionsWidget },
        ],
      },
    ],
  },
  {
    id: 'hobbies',
    title: 'Hobbies & Interests',
    subgroups: [
      { widgets: [soon('golf', 'Golf'), soon('reading', 'Reading'), soon('study', 'Study'), soon('movie', 'Movie')] },
    ],
  },
  {
    id: 'finance',
    title: 'Financial Status',
    subgroups: [],
  },
];

const SIZE_BREAK: Record<WidgetSize, string> = {
  sm: 'break-inside-avoid',
  md: 'break-inside-avoid',
  lg: 'break-inside-avoid',
};

// Fold state is remembered per device: a JSON array of folded group ids.
const FOLDED_KEY = 'fargaze.insights.foldedGroups';

// ── Page ──────────────────────────────────────────────────────────────────────

export default function InsightsPage() {
  const [crossActivityOptions, setCrossActivityOptions] = useState<string[]>([]);
  const [appliedFilter, setAppliedFilter] = useState<GlobalFilter>({
    timeMode: 'period',
    timePeriod: '',
    dateFrom: defaultPeriodFrom(),
    dateTo: defaultPeriodTo(),
    crossActivities: [],
  });

  // null until localStorage has been read, so folded groups never mount
  // their widgets (and never fetch) on the first render.
  const [folded, setFolded] = useState<Set<string> | null>(null);

  useEffect(() => {
    let ids: string[] = [];
    try {
      const raw = localStorage.getItem(FOLDED_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      if (Array.isArray(parsed)) ids = parsed.filter((v): v is string => typeof v === 'string');
    } catch {}
    setFolded(new Set(ids));
  }, []);

  const saveFolded = (next: Set<string>) => {
    setFolded(next);
    try { localStorage.setItem(FOLDED_KEY, JSON.stringify([...next])); } catch {}
  };

  const toggleGroup = (id: string) => {
    const next = new Set(folded ?? []);
    if (next.has(id)) next.delete(id); else next.add(id);
    saveFolded(next);
  };

  const foldAll = () => saveFolded(new Set(GROUPS.map(g => g.id)));
  const unfoldAll = () => saveFolded(new Set());

  useEffect(() => {
    fetch('/api/cross-activities')
      .then(r => r.json())
      .then((values: string[]) => {
        setCrossActivityOptions(values);
        setAppliedFilter(prev => ({ ...prev, crossActivities: values }));
      })
      .catch(() => {});
  }, []);

  const linkClass =
    'text-xs text-stone-500 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-100 disabled:opacity-40 disabled:pointer-events-none';

  return (
    <NamesProvider>
    <div className="flex flex-col flex-1 px-4 py-6">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-base font-semibold text-stone-900 dark:text-zinc-50">Insights</h1>
          <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">Data-driven life analytics</p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button type="button" onClick={foldAll} disabled={folded === null} className={linkClass}>
            Fold all
          </button>
          <span className="text-xs text-stone-300 dark:text-zinc-600">·</span>
          <button type="button" onClick={unfoldAll} disabled={folded === null} className={linkClass}>
            Unfold all
          </button>
        </div>
      </div>

      <GlobalFilterBar
        filter={appliedFilter}
        onApply={setAppliedFilter}
        crossActivityOptions={crossActivityOptions}
      />

      {GROUPS.map(group => (
        <WidgetGroup
          key={group.id}
          title={group.title}
          widgetNames={group.subgroups.flatMap(s => s.widgets.filter(w => !isPlaceholder(w)).map(w => w.label))}
          plannedNames={group.subgroups.flatMap(s => s.widgets.filter(isPlaceholder).map(w => w.label))}
          folded={folded?.has(group.id) ?? false}
          onToggle={() => toggleGroup(group.id)}
        >
          {folded !== null && !group.subgroups.length && (
            <p className="text-xs text-stone-400 dark:text-zinc-500">No widgets planned yet.</p>
          )}
          {folded !== null && group.subgroups.map((sub, i) => (
            <div key={sub.label ?? i} className={i > 0 ? 'mt-6' : ''}>
              {sub.label && <WidgetSubgroupLabel>{sub.label}</WidgetSubgroupLabel>}
              <div className="columns-1 md:columns-2 lg:columns-3 gap-4">
                {sub.widgets.map(w => isPlaceholder(w) ? (
                  <div key={w.id} className="break-inside-avoid mb-4">
                    <div className="flex items-baseline justify-between gap-2 rounded-xl border border-dashed border-stone-300 dark:border-zinc-700 px-4 py-2.5">
                      <span className="text-sm text-stone-500 dark:text-zinc-400">{w.label}</span>
                      <span className="text-[10px] uppercase tracking-wide text-stone-400 dark:text-zinc-500">Planned</span>
                    </div>
                  </div>
                ) : (
                  <div key={w.id} className={`${SIZE_BREAK[w.size]} mb-4`}>
                    <w.component globalFilter={appliedFilter} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </WidgetGroup>
      ))}
    </div>
    </NamesProvider>
  );
}
