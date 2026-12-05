import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, ClipboardCopy, Play, Square } from 'lucide-react';
import {
  ALL_DEFENDER_ORDER,
  CREATURES,
  CreatureType,
  LEVELS,
  LevelId,
} from '../data/level1';
import { LabWorkerMessage } from '../balance/labTypes';
import { PLANNED_CREATURE_ORDER } from '../balance/planned/plannedCreatures';
import { PLANNED_DEFENDER_ORDER } from '../balance/planned/plannedDefs';
import {
  computeSizeCheckAverages,
  DEFAULT_SIZE_CHECK_COUNT,
  DEFAULT_SIZE_CHECK_GAP,
  DEFAULT_SUPPORT_PARTNER,
  DEFAULT_SUPPORT_PARTNER_FORM,
  DEFAULT_SUPPORT_TOWERS,
  formatSizeCheckPlainText,
  getAvailableSizeCheckTowers,
  getFormLabel,
  getPlannedCreatureMeta,
  getPlannedDefenderMeta,
  getSizeCheckCreatureDef,
  getSizeCheckDefenderDef,
  getSupportCandidateTowers,
  isPlannedCreature,
  isPlannedDefender,
  SIZE_CHECK_FORMS,
  SizeCheckConfig,
  SizeCheckCreatureType,
  SizeCheckDefenderType,
  SizeCheckForm,
  SizeCheckMapResult,
} from '../balance/sizeCheck';

interface SizeCheckPanelProps {
  playableLevels: LevelId[];
  defaultLevelId: LevelId;
  copyTextToClipboard: (text: string) => Promise<void>;
}

interface SizeCheckProgressState {
  completedUnits: number;
  totalUnits: number;
  levelId?: LevelId;
  label: string;
  phase: 'idle' | 'running' | 'done' | 'stopped';
}

type SortMode = 'tower' | 'per_crystal';

function formatCreatureOptionLabel(id: SizeCheckCreatureType): string {
  const c = getSizeCheckCreatureDef(id);
  const planned = getPlannedCreatureMeta(id);
  const traits: string[] = [];
  if (planned) traits.push(planned.first.toUpperCase());
  if (c.flying) traits.push('flying');
  if (c.armor) traits.push(`armor ${Math.round(c.armor * 100)}%`);
  if (c.arrowResist) traits.push(`arrow resist ${Math.round(c.arrowResist * 100)}%`);
  if (c.laserResist) traits.push(`laser resist ${Math.round(c.laserResist * 100)}%`);
  if (c.frostproof) traits.push('frostproof');
  if (c.regen) traits.push('heals');
  if (c.healer) traits.push('healer aura');
  if (c.splitsInto) traits.push('splits');
  if (c.isBoss) traits.push('boss');
  const suffix = traits.length > 0 ? ` (${traits.join(', ')})` : '';
  return `${c.name}${suffix}`;
}

export const SizeCheckPanel: React.FC<SizeCheckPanelProps> = ({
  playableLevels,
  defaultLevelId,
  copyTextToClipboard,
}) => {
  const initialLevel: LevelId = playableLevels.includes(defaultLevelId)
    ? defaultLevelId
    : playableLevels[0] || 'w1-l1';

  const builtCreatureIds = useMemo(
    () => Object.keys(CREATURES) as CreatureType[],
    []
  );

  const [includePlanned, setIncludePlanned] = useState<boolean>(false);

  const availableTowers = useMemo(
    () => getAvailableSizeCheckTowers(includePlanned),
    [includePlanned]
  );

  const partnerCandidates = useMemo(
    () =>
      availableTowers.filter(
        (t) => getSizeCheckDefenderDef(t).kind !== 'trail'
      ),
    [availableTowers]
  );

  const supportCandidates = useMemo(
    () => getSupportCandidateTowers(includePlanned),
    [includePlanned]
  );

  const [selectedLevel, setSelectedLevel] = useState<LevelId>(initialLevel);
  const [creature, setCreature] = useState<SizeCheckCreatureType>('wisp');
  const [countInput, setCountInput] = useState<string>(
    String(DEFAULT_SIZE_CHECK_COUNT)
  );
  const [gapInput, setGapInput] = useState<string>(
    String(DEFAULT_SIZE_CHECK_GAP)
  );

  const [selectedDamageTowers, setSelectedDamageTowers] = useState<
    SizeCheckDefenderType[]
  >(() => [...ALL_DEFENDER_ORDER]);

  const [runSupport, setRunSupport] = useState<boolean>(true);
  const [supportPartner, setSupportPartner] = useState<SizeCheckDefenderType>(
    DEFAULT_SUPPORT_PARTNER
  );
  const [supportPartnerForm, setSupportPartnerForm] = useState<SizeCheckForm>(
    DEFAULT_SUPPORT_PARTNER_FORM
  );
  const [selectedSupportTowers, setSelectedSupportTowers] = useState<
    SizeCheckDefenderType[]
  >(() => [...DEFAULT_SUPPORT_TOWERS]);

  const [sortMode, setSortMode] = useState<SortMode>('tower');
  const [running, setRunning] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [elapsedMs, setElapsedMs] = useState<number>(0);

  const [lastConfig, setLastConfig] = useState<SizeCheckConfig | null>(null);
  const [mapResults, setMapResults] = useState<SizeCheckMapResult[]>([]);
  const [progress, setProgress] = useState<SizeCheckProgressState>({
    completedUnits: 0,
    totalUnits: 0,
    label: '',
    phase: 'idle',
  });

  const workerRef = useRef<Worker | null>(null);
  const runIdRef = useRef<number>(0);
  const startedAtRef = useRef<number>(0);

  const terminateWorker = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      terminateWorker();
    };
  }, [terminateWorker]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setElapsedMs(Date.now() - startedAtRef.current);
    }, 250);
    return () => window.clearInterval(id);
  }, [running]);

  const handleToggleIncludePlanned = useCallback((next: boolean) => {
    setIncludePlanned(next);
    if (!next) {
      setSelectedDamageTowers((prev) =>
        prev.filter((t) => !isPlannedDefender(t))
      );
      setSelectedSupportTowers((prev) =>
        prev.filter((t) => !isPlannedDefender(t))
      );
      setCreature((prev) => (isPlannedCreature(prev) ? 'wisp' : prev));
      setSupportPartner((prev) =>
        isPlannedDefender(prev) ? DEFAULT_SUPPORT_PARTNER : prev
      );
    }
  }, []);

  const toggleDamageTower = useCallback((tower: SizeCheckDefenderType) => {
    setSelectedDamageTowers((prev) =>
      prev.includes(tower) ? prev.filter((t) => t !== tower) : [...prev, tower]
    );
  }, []);

  const toggleSupportTower = useCallback((tower: SizeCheckDefenderType) => {
    setSelectedSupportTowers((prev) =>
      prev.includes(tower) ? prev.filter((t) => t !== tower) : [...prev, tower]
    );
  }, []);

  const handleStop = useCallback(() => {
    terminateWorker();
    setRunning(false);
    setProgress((prev) => ({
      ...prev,
      phase: 'stopped',
    }));
  }, [terminateWorker]);

  const startRun = useCallback(
    (levelIds: LevelId[]) => {
      if (levelIds.length === 0) return;

      const parsedCount = Math.max(
        1,
        Math.min(100, Math.round(Number(countInput) || DEFAULT_SIZE_CHECK_COUNT))
      );
      const parsedGap = Math.max(
        0.05,
        Math.min(20, Number(gapInput) || DEFAULT_SIZE_CHECK_GAP)
      );

      const orderedDamageTowers = availableTowers.filter((t) =>
        selectedDamageTowers.includes(t)
      );
      const orderedSupportTowers = runSupport
        ? supportCandidates.filter((t) => selectedSupportTowers.includes(t))
        : [];

      if (orderedDamageTowers.length === 0 && orderedSupportTowers.length === 0) {
        setErrorMsg('Tick at least one tower to test.');
        return;
      }

      terminateWorker();
      setErrorMsg(null);
      setCopied(false);

      const config: SizeCheckConfig = {
        levelIds,
        creature,
        count: parsedCount,
        gap: parsedGap,
        includePlanned,
        damageTowers: orderedDamageTowers,
        runSupport: orderedSupportTowers.length > 0,
        supportPartner,
        supportPartnerForm,
        supportTowers: orderedSupportTowers,
      };

      const nextRunId = runIdRef.current + 1;
      runIdRef.current = nextRunId;

      const dmgUnits = orderedDamageTowers.length * SIZE_CHECK_FORMS.length;
      const supUnits =
        orderedSupportTowers.length > 0
          ? 1 + orderedSupportTowers.length * SIZE_CHECK_FORMS.length
          : 0;
      const totalUnits = Math.max(1, levelIds.length * (dmgUnits + supUnits));

      setLastConfig(config);
      setMapResults([]);
      setProgress({
        completedUnits: 0,
        totalUnits,
        levelId: levelIds[0],
        label: 'Starting size check',
        phase: 'running',
      });
      startedAtRef.current = Date.now();
      setElapsedMs(0);
      setRunning(true);

      const worker = new Worker(
        new URL('../balance/labWorker.ts', import.meta.url),
        { type: 'module' }
      );
      workerRef.current = worker;

      worker.onmessage = (event: MessageEvent<LabWorkerMessage>) => {
        const msg = event.data;
        if (!msg || msg.runId !== runIdRef.current) return;

        if (msg.type === 'size_check_progress') {
          setProgress({
            completedUnits: msg.completedUnits,
            totalUnits: msg.totalUnits,
            levelId: msg.levelId,
            label: msg.label,
            phase: 'running',
          });
        } else if (msg.type === 'size_check_map_done') {
          setMapResults((prev) => [...prev, msg.mapResult]);
        } else if (msg.type === 'size_check_done') {
          setElapsedMs(msg.elapsedMs);
          setProgress((prev) => ({
            ...prev,
            completedUnits: prev.totalUnits,
            phase: 'done',
          }));
          setRunning(false);
          terminateWorker();
        } else if (msg.type === 'error') {
          setErrorMsg(msg.message);
          setRunning(false);
          setProgress((prev) => ({ ...prev, phase: 'stopped' }));
          terminateWorker();
        }
      };

      worker.onerror = (err) => {
        setErrorMsg(err.message || 'Size Check worker encountered an error.');
        setRunning(false);
        setProgress((prev) => ({ ...prev, phase: 'stopped' }));
        terminateWorker();
      };

      worker.postMessage({
        type: 'run_size_check',
        runId: nextRunId,
        config,
      });
    },
    [
      availableTowers,
      countInput,
      creature,
      gapInput,
      includePlanned,
      runSupport,
      selectedDamageTowers,
      selectedSupportTowers,
      supportCandidates,
      supportPartner,
      supportPartnerForm,
      terminateWorker,
    ]
  );

  const handleRunSingleMap = useCallback(() => {
    startRun([selectedLevel]);
  }, [selectedLevel, startRun]);

  const handleRunAllMaps = useCallback(() => {
    startRun(playableLevels);
  }, [playableLevels, startRun]);

  const handleCopyResults = useCallback(async () => {
    if (!lastConfig || mapResults.length === 0) return;
    const text = formatSizeCheckPlainText(lastConfig, mapResults);
    await copyTextToClipboard(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2200);
  }, [copyTextToClipboard, lastConfig, mapResults]);

  const averages = useMemo(
    () => computeSizeCheckAverages(mapResults),
    [mapResults]
  );

  const sortedAverageDamageRows = useMemo(() => {
    const rows = [...averages.averageDamageRows];
    if (sortMode === 'per_crystal') {
      rows.sort((a, b) => b.avgDmgPerCrystal - a.avgDmgPerCrystal);
    }
    return rows;
  }, [averages.averageDamageRows, sortMode]);

  const sortedAverageSupportRows = useMemo(() => {
    const rows = [...averages.averageSupportRows];
    if (sortMode === 'per_crystal') {
      rows.sort((a, b) => b.avgGainPerCrystal - a.avgGainPerCrystal);
    }
    return rows;
  }, [averages.averageSupportRows, sortMode]);

  const pctRatio =
    progress.totalUnits > 0
      ? Math.min(1, Math.max(0, progress.completedUnits / progress.totalUnits))
      : 0;
  const pctDisplay = Math.round(pctRatio * 100);

  const statusLine = useMemo(() => {
    if (progress.phase === 'idle') return '';
    if (progress.phase === 'done') {
      return `Finished ${mapResults.length} ${mapResults.length === 1 ? 'map' : 'maps'}`;
    }
    if (progress.phase === 'stopped') {
      return 'Stopped early. Partial results are shown below.';
    }
    const lv = progress.levelId ? LEVELS[progress.levelId] : null;
    const lvTag = lv ? `${lv.id.toUpperCase()} (${lv.name})` : '';
    return `${lvTag} · ${progress.label}`;
  }, [mapResults.length, progress]);

  const partnerName = lastConfig
    ? getSizeCheckDefenderDef(lastConfig.supportPartner).name
    : getSizeCheckDefenderDef(supportPartner).name;
  const partnerFormText = lastConfig
    ? getFormLabel(lastConfig.supportPartner, lastConfig.supportPartnerForm)
    : getFormLabel(supportPartner, supportPartnerForm);

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      {/* Controls & Tower Selection */}
      <div className="border-b border-slate-800 bg-[#0f1524] px-4 xl:px-6 py-3 shrink-0 space-y-3">
        {/* Top Row: Wave Setup + Run / Copy Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-xs text-slate-300">
              <span className="font-medium text-slate-400">Map</span>
              <select
                value={selectedLevel}
                disabled={running}
                onChange={(e) => setSelectedLevel(e.target.value as LevelId)}
                className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-100 focus:border-cyan-400 focus:outline-none disabled:opacity-50"
              >
                {playableLevels.map((id) => {
                  const lv = LEVELS[id];
                  return (
                    <option key={id} value={id}>
                      {lv.id.toUpperCase()} · {lv.worldName} L{lv.num}: {lv.name}
                    </option>
                  );
                })}
              </select>
            </label>

            <label className="flex items-center gap-2 text-xs text-slate-300">
              <span className="font-medium text-slate-400">Creature</span>
              <select
                value={creature}
                disabled={running}
                onChange={(e) =>
                  setCreature(e.target.value as SizeCheckCreatureType)
                }
                className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-100 focus:border-cyan-400 focus:outline-none disabled:opacity-50"
              >
                <optgroup label="Built (Worlds 1-3)">
                  {builtCreatureIds.map((id) => (
                    <option key={id} value={id}>
                      {formatCreatureOptionLabel(id)}
                    </option>
                  ))}
                </optgroup>
                {includePlanned && (
                  <optgroup label="Planned (Worlds 3-8)">
                    {PLANNED_CREATURE_ORDER.map((id) => (
                      <option key={id} value={id}>
                        {formatCreatureOptionLabel(id)}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </label>

            <label className="flex items-center gap-1.5 text-xs text-slate-300">
              <span className="font-medium text-slate-400">Count</span>
              <input
                type="number"
                min={1}
                max={100}
                step={1}
                disabled={running}
                value={countInput}
                onChange={(e) => setCountInput(e.target.value)}
                className="w-16 rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs font-medium text-slate-100 tabular-nums focus:border-cyan-400 focus:outline-none disabled:opacity-50"
              />
            </label>

            <label className="flex items-center gap-1.5 text-xs text-slate-300">
              <span className="font-medium text-slate-400">Gap (s)</span>
              <input
                type="number"
                min={0.1}
                max={20}
                step={0.1}
                disabled={running}
                value={gapInput}
                onChange={(e) => setGapInput(e.target.value)}
                className="w-16 rounded-md border border-slate-700 bg-slate-900 px-2 py-1.5 text-xs font-medium text-slate-100 tabular-nums focus:border-cyan-400 focus:outline-none disabled:opacity-50"
              />
            </label>

            <label
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-xs font-medium cursor-pointer select-none transition-colors ${
                includePlanned
                  ? 'border-amber-400/65 bg-amber-500/15 text-amber-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
              } ${running ? 'opacity-50 pointer-events-none' : ''}`}
            >
              <input
                type="checkbox"
                checked={includePlanned}
                disabled={running}
                onChange={(e) => handleToggleIncludePlanned(e.target.checked)}
                className="h-3.5 w-3.5 accent-amber-400"
              />
              <span>Include planned towers</span>
            </label>

            {!running ? (
              <>
                <button
                  type="button"
                  onClick={handleRunSingleMap}
                  className="inline-flex items-center gap-1.5 rounded-md bg-cyan-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-cyan-400 transition-colors cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Run map
                </button>
                <button
                  type="button"
                  onClick={handleRunAllMaps}
                  className="inline-flex items-center gap-1.5 rounded-md border border-cyan-400/70 bg-cyan-500/15 px-3.5 py-1.5 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 transition-colors cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5 fill-current" />
                  Run all maps ({playableLevels.length})
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleStop}
                className="inline-flex items-center gap-1.5 rounded-md border border-rose-500/70 bg-rose-500/15 px-3.5 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 transition-colors cursor-pointer"
              >
                <Square className="h-3 w-3 fill-current" />
                Stop
              </button>
            )}

            <button
              type="button"
              disabled={mapResults.length === 0}
              onClick={handleCopyResults}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-cyan-400/70 hover:text-white transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  Copied
                </>
              ) : (
                <>
                  <ClipboardCopy className="h-3.5 w-3.5" />
                  Copy results
                </>
              )}
            </button>
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-300">
            <span className="font-medium text-slate-400">Sort</span>
            <select
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="rounded-md border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-medium text-slate-100 focus:border-cyan-400 focus:outline-none"
            >
              <option value="tower">Tower order</option>
              <option value="per_crystal">Highest dmg / crystal</option>
            </select>
          </label>
        </div>

        {/* Damage Check Tower Selection */}
        <div className="space-y-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-semibold text-slate-300">Damage check:</span>
              <button
                type="button"
                disabled={running}
                onClick={() => setSelectedDamageTowers([...availableTowers])}
                className="text-[11px] text-cyan-300 hover:text-cyan-200 underline underline-offset-2 cursor-pointer disabled:opacity-50"
              >
                All
              </button>
              {includePlanned && (
                <>
                  <button
                    type="button"
                    disabled={running}
                    onClick={() =>
                      setSelectedDamageTowers([...ALL_DEFENDER_ORDER])
                    }
                    className="text-[11px] text-slate-300 hover:text-white underline underline-offset-2 cursor-pointer disabled:opacity-50"
                  >
                    Built only
                  </button>
                  <button
                    type="button"
                    disabled={running}
                    onClick={() =>
                      setSelectedDamageTowers([...PLANNED_DEFENDER_ORDER])
                    }
                    className="text-[11px] text-amber-300 hover:text-amber-200 underline underline-offset-2 cursor-pointer disabled:opacity-50"
                  >
                    Planned only
                  </button>
                </>
              )}
              <button
                type="button"
                disabled={running}
                onClick={() => setSelectedDamageTowers([])}
                className="text-[11px] text-slate-400 hover:text-slate-200 underline underline-offset-2 cursor-pointer disabled:opacity-50"
              >
                None
              </button>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {ALL_DEFENDER_ORDER.map((tower) => {
                const checked = selectedDamageTowers.includes(tower);
                return (
                  <label
                    key={tower}
                    className={`inline-flex items-center gap-1.5 rounded border px-2 py-1 text-[11px] cursor-pointer select-none transition-colors ${
                      checked
                        ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-100'
                        : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-700'
                    } ${running ? 'opacity-60 pointer-events-none' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={running}
                      onChange={() => toggleDamageTower(tower)}
                      className="h-3 w-3 accent-cyan-400"
                    />
                    <span>{getSizeCheckDefenderDef(tower).name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {includePlanned && (
            <div className="flex flex-wrap items-center gap-1.5 max-h-28 overflow-y-auto pr-1 border-t border-slate-800/70 pt-2">
              <span className="text-[11px] font-semibold text-amber-300/90 mr-1">
                Planned (W3-W8):
              </span>
              {PLANNED_DEFENDER_ORDER.map((tower) => {
                const checked = selectedDamageTowers.includes(tower);
                const meta = getPlannedDefenderMeta(tower);
                return (
                  <label
                    key={tower}
                    className={`inline-flex items-center gap-1.5 rounded border px-2 py-1 text-[11px] cursor-pointer select-none transition-colors ${
                      checked
                        ? 'border-amber-400/60 bg-amber-500/15 text-amber-100'
                        : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-700'
                    } ${running ? 'opacity-60 pointer-events-none' : ''}`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={running}
                      onChange={() => toggleDamageTower(tower)}
                      className="h-3 w-3 accent-amber-400"
                    />
                    <span>{getSizeCheckDefenderDef(tower).name}</span>
                    {meta && (
                      <span className="text-[10px] text-slate-400">
                        {meta.first.toUpperCase()}
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          )}
        </div>

        {/* Support Check Selection */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs border-t border-slate-800/80 pt-2.5">
          <label className="inline-flex items-center gap-1.5 font-semibold text-slate-300 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={runSupport}
              disabled={running}
              onChange={(e) => setRunSupport(e.target.checked)}
              className="h-3.5 w-3.5 accent-cyan-400"
            />
            <span>Support check:</span>
          </label>

          <label className="flex items-center gap-1.5 text-[11px] text-slate-300">
            <span className="text-slate-400">Partner</span>
            <select
              value={supportPartner}
              disabled={running || !runSupport}
              onChange={(e) =>
                setSupportPartner(e.target.value as SizeCheckDefenderType)
              }
              className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-medium text-slate-100 focus:border-cyan-400 focus:outline-none disabled:opacity-50"
            >
              {partnerCandidates.map((t) => {
                const meta = getPlannedDefenderMeta(t);
                return (
                  <option key={t} value={t}>
                    {getSizeCheckDefenderDef(t).name}
                    {meta ? ` (${meta.first.toUpperCase()})` : ''}
                  </option>
                );
              })}
            </select>
          </label>

          <label className="flex items-center gap-1.5 text-[11px] text-slate-300">
            <span className="text-slate-400">Form</span>
            <select
              value={supportPartnerForm}
              disabled={running || !runSupport}
              onChange={(e) =>
                setSupportPartnerForm(e.target.value as SizeCheckForm)
              }
              className="rounded border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-medium text-slate-100 focus:border-cyan-400 focus:outline-none disabled:opacity-50"
            >
              {SIZE_CHECK_FORMS.map((f) => (
                <option key={f} value={f}>
                  {getFormLabel(supportPartner, f)}
                </option>
              ))}
            </select>
          </label>

          <div className="flex flex-wrap items-center gap-1.5">
            {supportCandidates.map((tower) => {
              const checked = selectedSupportTowers.includes(tower);
              const meta = getPlannedDefenderMeta(tower);
              return (
                <label
                  key={tower}
                  className={`inline-flex items-center gap-1.5 rounded border px-2 py-1 text-[11px] cursor-pointer select-none transition-colors ${
                    checked && runSupport
                      ? meta
                        ? 'border-amber-400/60 bg-amber-500/15 text-amber-100'
                        : 'border-indigo-400/60 bg-indigo-500/15 text-indigo-100'
                      : 'border-slate-800 bg-slate-900/70 text-slate-400 hover:border-slate-700'
                  } ${running || !runSupport ? 'opacity-50 pointer-events-none' : ''}`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    disabled={running || !runSupport}
                    onChange={() => toggleSupportTower(tower)}
                    className="h-3 w-3 accent-indigo-400"
                  />
                  <span>{getSizeCheckDefenderDef(tower).name}</span>
                  {meta && (
                    <span className="text-[10px] text-slate-400">
                      {meta.first.toUpperCase()}
                    </span>
                  )}
                </label>
              );
            })}
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      {progress.phase !== 'idle' && (
        <div className="border-b border-slate-800 bg-[#0d1322] px-4 xl:px-6 py-2 shrink-0">
          <div className="flex items-center justify-between gap-4 text-xs">
            <span className="text-slate-300 truncate">{statusLine}</span>
            <span className="text-slate-400 tabular-nums shrink-0">
              {pctDisplay}% ({progress.completedUnits}/{progress.totalUnits}) ·{' '}
              {(elapsedMs / 1000).toFixed(1)}s
            </span>
          </div>
          <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className={`h-full transition-all duration-150 ${
                progress.phase === 'stopped'
                  ? 'bg-amber-400'
                  : progress.phase === 'done'
                    ? 'bg-emerald-400'
                    : 'bg-cyan-400'
              }`}
              style={{ width: `${pctDisplay}%` }}
            />
          </div>
        </div>
      )}

      {/* Error Notice */}
      {errorMsg && (
        <div className="border-b border-rose-500/40 bg-rose-950/50 px-4 xl:px-6 py-2 text-xs text-rose-200 shrink-0">
          {errorMsg}
        </div>
      )}

      {/* Results Area */}
      <main className="flex-1 overflow-y-auto px-4 xl:px-6 py-4 space-y-6">
        {mapResults.length === 0 ? (
          <div className="mx-auto max-w-2xl rounded-lg border border-slate-800 bg-[#111829] p-6 text-center space-y-2">
            <p className="text-sm font-medium text-slate-200">
              Tower Size Check (Damage &amp; Support Throughput)
            </p>
            <p className="text-xs text-slate-400 leading-relaxed">
              Tests each tower alone across every sampled placement spot against
              a health x200 creature stream (Anchor damage 0) so the whole wave
              walks the trail. Support check measures extra damage gained by a
              partner tower per support crystal.
            </p>
          </div>
        ) : (
          <>
            {/* Multi-map Average Card */}
            {mapResults.length > 1 && (
              <section className="rounded-lg border border-cyan-500/35 bg-[#101728] overflow-hidden">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#131d33] px-4 py-2.5">
                  <div>
                    <h2 className="text-sm font-semibold text-white">
                      Average across {mapResults.length} maps
                    </h2>
                    {lastConfig && (
                      <p className="text-[11px] text-slate-400">
                        {getSizeCheckCreatureDef(lastConfig.creature).name} ×{' '}
                        {lastConfig.count} · {lastConfig.gap}s gap · HP ×200 ·
                        Anchor dmg 0
                      </p>
                    )}
                  </div>
                </div>

                <div className="p-4 space-y-5">
                  {sortedAverageDamageRows.length > 0 && (
                    <div>
                      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
                        Damage Check (Average)
                      </h3>
                      <div className="overflow-x-auto rounded border border-slate-800">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead className="bg-[#0c1220] text-slate-400">
                            <tr>
                              <th className="px-3 py-2 font-medium">Tower</th>
                              <th className="px-3 py-2 font-medium">Form</th>
                              <th className="px-3 py-2 font-medium text-right">
                                Avg Damage
                              </th>
                              <th className="px-3 py-2 font-medium text-right">
                                Crystals
                              </th>
                              <th className="px-3 py-2 font-medium text-right">
                                Avg Dmg / Crystal
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/80">
                            {sortedAverageDamageRows.map((row) => (
                              <tr
                                key={`avg-dmg-${row.tower}-${row.form}`}
                                className="hover:bg-slate-800/30"
                              >
                                <td className="px-3 py-1.5 font-medium text-slate-100">
                                  {getSizeCheckDefenderDef(row.tower).name}
                                  {isPlannedDefender(row.tower) && (
                                    <span className="ml-1.5 text-[10px] text-amber-300/85">
                                      planned
                                    </span>
                                  )}
                                </td>
                                <td className="px-3 py-1.5 text-slate-300">
                                  {row.formLabel}
                                </td>
                                <td className="px-3 py-1.5 text-right tabular-nums text-slate-200">
                                  {row.avgDamage.toLocaleString()}
                                </td>
                                <td className="px-3 py-1.5 text-right tabular-nums text-slate-400">
                                  {row.cost}
                                </td>
                                <td className="px-3 py-1.5 text-right tabular-nums font-semibold text-cyan-300">
                                  {row.avgDmgPerCrystal.toFixed(1)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {sortedAverageSupportRows.length > 0 && (
                    <div>
                      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                          Support Check (Average)
                        </h3>
                        <span className="text-[11px] text-slate-400">
                          Partner: {partnerName} {partnerFormText} · Avg alone:{' '}
                          <span className="text-slate-200 tabular-nums font-medium">
                            {(
                              averages.averagePartnerAloneDamage ?? 0
                            ).toLocaleString()}
                          </span>
                        </span>
                      </div>
                      <div className="overflow-x-auto rounded border border-slate-800">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead className="bg-[#0c1220] text-slate-400">
                            <tr>
                              <th className="px-3 py-2 font-medium">
                                Support Tower
                              </th>
                              <th className="px-3 py-2 font-medium">Form</th>
                              <th className="px-3 py-2 font-medium text-right">
                                Avg Extra Dmg
                              </th>
                              <th className="px-3 py-2 font-medium text-right">
                                Crystals
                              </th>
                              <th className="px-3 py-2 font-medium text-right">
                                Avg Extra Dmg / Crystal
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/80">
                            {sortedAverageSupportRows.map((row) => (
                              <tr
                                key={`avg-sup-${row.tower}-${row.form}`}
                                className="hover:bg-slate-800/30"
                              >
                                <td className="px-3 py-1.5 font-medium text-slate-100">
                                  {getSizeCheckDefenderDef(row.tower).name}
                                  {isPlannedDefender(row.tower) && (
                                    <span className="ml-1.5 text-[10px] text-amber-300/85">
                                      planned
                                    </span>
                                  )}
                                </td>
                                <td className="px-3 py-1.5 text-slate-300">
                                  {row.formLabel}
                                </td>
                                <td className="px-3 py-1.5 text-right tabular-nums text-slate-200">
                                  {row.avgGain >= 0
                                    ? `+${row.avgGain.toLocaleString()}`
                                    : row.avgGain.toLocaleString()}
                                </td>
                                <td className="px-3 py-1.5 text-right tabular-nums text-slate-400">
                                  {row.cost}
                                </td>
                                <td className="px-3 py-1.5 text-right tabular-nums font-semibold text-indigo-300">
                                  {row.avgGainPerCrystal.toFixed(2)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* Per-Map Results */}
            {mapResults.map((mr) => {
              const lv = LEVELS[mr.levelId];
              const dmgRows =
                sortMode === 'per_crystal'
                  ? [...mr.damageRows].sort(
                      (a, b) => b.dmgPerCrystal - a.dmgPerCrystal
                    )
                  : mr.damageRows;
              const supRows =
                sortMode === 'per_crystal'
                  ? [...mr.supportRows].sort(
                      (a, b) => b.gainPerCrystal - a.gainPerCrystal
                    )
                  : mr.supportRows;

              return (
                <section
                  key={mr.levelId}
                  className="rounded-lg border border-slate-800 bg-[#101728] overflow-hidden"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#121a2d] px-4 py-2.5">
                    <div>
                      <h2 className="text-sm font-semibold text-white">
                        {mr.levelId.toUpperCase()}
                        {lv ? ` · ${lv.worldName} L${lv.num}: ${lv.name}` : ''}
                      </h2>
                      {lastConfig && mapResults.length === 1 && (
                        <p className="text-[11px] text-slate-400">
                          {getSizeCheckCreatureDef(lastConfig.creature).name} ×{' '}
                          {lastConfig.count} · {lastConfig.gap}s gap · HP ×200 ·
                          Anchor dmg 0
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="p-4 space-y-5">
                    {dmgRows.length > 0 && (
                      <div>
                        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wider text-cyan-300">
                          Damage Check
                        </h3>
                        <div className="overflow-x-auto rounded border border-slate-800">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead className="bg-[#0c1220] text-slate-400">
                              <tr>
                                <th className="px-3 py-2 font-medium">Tower</th>
                                <th className="px-3 py-2 font-medium">Form</th>
                                <th className="px-3 py-2 font-medium text-right">
                                  Damage
                                </th>
                                <th className="px-3 py-2 font-medium text-right">
                                  Crystals
                                </th>
                                <th className="px-3 py-2 font-medium text-right">
                                  Dmg / Crystal
                                </th>
                                <th className="px-3 py-2 font-medium text-right">
                                  Best Spot
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/80">
                              {dmgRows.map((row) => (
                                <tr
                                  key={`${mr.levelId}-dmg-${row.tower}-${row.form}`}
                                  className="hover:bg-slate-800/30"
                                >
                                  <td className="px-3 py-1.5 font-medium text-slate-100">
                                    {getSizeCheckDefenderDef(row.tower).name}
                                    {isPlannedDefender(row.tower) && (
                                      <span className="ml-1.5 text-[10px] text-amber-300/85">
                                        planned
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-3 py-1.5 text-slate-300">
                                    {row.formLabel}
                                  </td>
                                  <td className="px-3 py-1.5 text-right tabular-nums text-slate-200">
                                    {row.damage.toLocaleString()}
                                  </td>
                                  <td className="px-3 py-1.5 text-right tabular-nums text-slate-400">
                                    {row.cost}
                                  </td>
                                  <td className="px-3 py-1.5 text-right tabular-nums font-semibold text-cyan-300">
                                    {row.dmgPerCrystal.toFixed(1)}
                                  </td>
                                  <td className="px-3 py-1.5 text-right font-mono text-[11px] text-slate-400">
                                    {row.bestSpot || '-'}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}

                    {supRows.length > 0 && (
                      <div>
                        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                          <h3 className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
                            Support Check
                          </h3>
                          <span className="text-[11px] text-slate-400">
                            Partner: {partnerName} {partnerFormText} · Alone:{' '}
                            <span className="text-slate-200 tabular-nums font-medium">
                              {(mr.partnerAloneDamage ?? 0).toLocaleString()}
                            </span>{' '}
                            {mr.partnerBestSpot ? (
                              <span className="font-mono text-slate-500">
                                ({mr.partnerBestSpot})
                              </span>
                            ) : null}
                          </span>
                        </div>
                        <div className="overflow-x-auto rounded border border-slate-800">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead className="bg-[#0c1220] text-slate-400">
                              <tr>
                                <th className="px-3 py-2 font-medium">
                                  Support Tower
                                </th>
                                <th className="px-3 py-2 font-medium">Form</th>
                                <th className="px-3 py-2 font-medium text-right">
                                  Extra Dmg
                                </th>
                                <th className="px-3 py-2 font-medium text-right">
                                  Crystals
                                </th>
                                <th className="px-3 py-2 font-medium text-right">
                                  Extra Dmg / Crystal
                                </th>
                                <th className="px-3 py-2 font-medium text-right">
                                  Best Spot
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/80">
                              {supRows.map((row) => (
                                <tr
                                  key={`${mr.levelId}-sup-${row.tower}-${row.form}`}
                                  className="hover:bg-slate-800/30"
                                >
                                  <td className="px-3 py-1.5 font-medium text-slate-100">
                                    {getSizeCheckDefenderDef(row.tower).name}
                                    {isPlannedDefender(row.tower) && (
                                      <span className="ml-1.5 text-[10px] text-amber-300/85">
                                        planned
                                      </span>
                                    )}
                                  </td>
                                  <td className="px-3 py-1.5 text-slate-300">
                                    {row.formLabel}
                                  </td>
                                  <td className="px-3 py-1.5 text-right tabular-nums text-slate-200">
                                    {row.gain >= 0
                                      ? `+${row.gain.toLocaleString()}`
                                      : row.gain.toLocaleString()}
                                  </td>
                                  <td className="px-3 py-1.5 text-right tabular-nums text-slate-400">
                                    {row.cost}
                                  </td>
                                  <td className="px-3 py-1.5 text-right tabular-nums font-semibold text-indigo-300">
                                    {row.gainPerCrystal.toFixed(2)}
                                  </td>
                                  <td className="px-3 py-1.5 text-right font-mono text-[11px] text-slate-400">
                                    {row.bestSpot || '-'}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              );
            })}
          </>
        )}
      </main>
    </div>
  );
};
