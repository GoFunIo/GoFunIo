import { useEffect, useState } from 'react';
import { CalendarClock, Lock } from 'lucide-react';

import { usePermissions } from '@/features/dashboard/hooks/usePermissions';
import {
  useAlertPolicy,
  useUpdateAlertPolicy,
} from '@/features/dashboard/hooks/notificationCenter.hooks';

import { Input } from '@/components/ui/Input';
import { BlockWrapper } from '@/features/dashboard/ui/BlockWrapper';
import { BoardButton } from '@/features/dashboard/ui/BoardButton';
import { IconWrapper } from '@/features/dashboard/ui/IconWrapper';
import { Select } from '@/features/dashboard/ui/Select';

import { formatDays } from '@/utils/formatDays';
import { getErrorMessage } from '@/utils/getErrorMessage';

import {
  useCreateDeadlineKind,
  useDeadlinesKinds,
  useRenameDeadlineKind,
  useDeleteDeadlineKind,
} from '../hooks/vehicleDeadlineKinds.hooks';

import { DeadlineKindType, LocalDeadlineKindType } from '../types/VehicleDeadlineKindsTypes';

import { DeadlineTypeButton } from '../ui/DeadlineTypeButton';

const DEFAULT_LEAD_DAYS = [30, 14, 7, 0];

const TIMEZONE_OPTIONS = [
  { id: 1, value: 'Europe/Warsaw', label: 'Europe/Warsaw (Polska)' },
  { id: 2, value: 'Europe/London', label: 'Europe/London' },
  { id: 3, value: 'Europe/Berlin', label: 'Europe/Berlin' },
  { id: 4, value: 'UTC', label: 'UTC' },
];

export function AlertPolicyCard() {
  const { canManageAlertPolicy } = usePermissions();

  const { data: policy, isLoading: isPolicyLoading } = useAlertPolicy();
  const { data: deadlinesTypes } = useDeadlinesKinds();

  const createDeadlineKindMutation = useCreateDeadlineKind();
  const renameDeadlineKindMutation = useRenameDeadlineKind();
  const deleteDeadlineKindMutation = useDeleteDeadlineKind();
  const updatePolicyMutation = useUpdateAlertPolicy();

  const [newSetting, setNewSetting] = useState('');
  const [leadDays, setLeadDays] = useState<number[]>(DEFAULT_LEAD_DAYS);

  const [newType, setNewType] = useState('');

  const [types, setTypes] = useState<LocalDeadlineKindType[]>([]);

  const [savedTypes, setSavedTypes] = useState<DeadlineKindType[]>([]);

  const [enabledKinds, setEnabledKinds] = useState<string[]>([]);
  const [timeZone, setTimeZone] = useState('Europe/Warsaw');

  const [policyError, setPolicyError] = useState<string | null>(null);

  const isSaving =
    createDeadlineKindMutation.isPending ||
    renameDeadlineKindMutation.isPending ||
    deleteDeadlineKindMutation.isPending ||
    updatePolicyMutation.isPending;

  useEffect(() => {
    if (!deadlinesTypes) return;

    setTypes(deadlinesTypes);
    setSavedTypes(deadlinesTypes);
  }, [deadlinesTypes]);

  useEffect(() => {
    if (!policy) return;

    setLeadDays(policy.leadDays);
    setEnabledKinds(policy.enabledDeadlineKinds);
    setTimeZone(policy.timeZone);
  }, [policy]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;

    if (/^\d*$/.test(value)) {
      setNewSetting(value);
    }
  };

  const addSetting = () => {
    const value = Number(newSetting);

    if (!newSetting || value < 0 || value > 365) return;

    if (leadDays.includes(value)) {
      setNewSetting('');
      return;
    }

    setLeadDays((prev) => [...prev, value]);
    setNewSetting('');
  };

  const removeSetting = (day: number) => {
    setLeadDays((prev) => prev.filter((d) => d !== day));
  };

  const validateAddButton = () => {
    const value = Number(newSetting);

    return !newSetting || leadDays.includes(value) || value < 0 || value > 365;
  };

  const handleResetToDefault = () => {
    setLeadDays(DEFAULT_LEAD_DAYS);
  };

  const addDeadlineKind = () => {
    const label = newType.trim();

    if (!label || label.length > 60) return;

    const alreadyExists = types.some((type) => type.label.toLowerCase() === label.toLowerCase());

    if (alreadyExists) return;

    const newDeadlineKind: LocalDeadlineKindType = {
      key: `local_${crypto.randomUUID()}`,
      label,
      builtIn: false,
    };

    setTypes((prev) => [...prev, newDeadlineKind]);
    setNewType('');
  };

  const renameDeadlineKind = (key: string, label: string) => {
    const normalizedLabel = label.trim();

    if (!normalizedLabel || normalizedLabel.length > 60) return;

    const alreadyExists = types.some(
      (type) => type.key !== key && type.label.toLowerCase() === normalizedLabel.toLowerCase(),
    );

    if (alreadyExists) return;

    setTypes((prev) =>
      prev.map((type) => (type.key === key ? { ...type, label: normalizedLabel } : type)),
    );
  };

  const deleteDeadlineKind = (key: string) => {
    setTypes((prev) => prev.filter((type) => type.key !== key));

    setEnabledKinds((prev) => prev.filter((kind) => kind !== key));
  };

  const toggleDeadlineKind = (kind: LocalDeadlineKindType) => {
    setEnabledKinds((prev) =>
      prev.includes(kind.key) ? prev.filter((key) => key !== kind.key) : [...prev, kind.key],
    );
  };

  const handleSavePolicy = async () => {
    setPolicyError(null);

    let currentTypes = [...types];
    let currentSavedTypes = [...savedTypes];
    let currentEnabledKinds = [...enabledKinds];

    try {
      const newTypes = currentTypes.filter((type) => type.key.startsWith('local_'));

      for (const type of newTypes) {
        const created = await createDeadlineKindMutation.mutateAsync({
          label: type.label,
        });

        currentTypes = currentTypes.map((item) => (item.key === type.key ? { ...created } : item));

        currentEnabledKinds = currentEnabledKinds.map((key) =>
          key === type.key ? created.key : key,
        );

        currentSavedTypes = [...currentSavedTypes, created];

        setTypes(currentTypes);
        setSavedTypes(currentSavedTypes);
        setEnabledKinds(currentEnabledKinds);
      }

      const renamedTypes = currentTypes.filter((type) => {
        if (type.key.startsWith('local_')) return false;

        const savedType = currentSavedTypes.find((saved) => saved.key === type.key);

        return savedType && savedType.label !== type.label;
      });

      for (const type of renamedTypes) {
        await renameDeadlineKindMutation.mutateAsync({
          id: type.key,
          formData: { label: type.label },
        });

        currentSavedTypes = currentSavedTypes.map((saved) =>
          saved.key === type.key ? { ...saved, label: type.label } : saved,
        );

        setSavedTypes(currentSavedTypes);
      }

      const deletedTypes = currentSavedTypes.filter(
        (saved) => !currentTypes.some((type) => type.key === saved.key),
      );

      for (const type of deletedTypes) {
        await deleteDeadlineKindMutation.mutateAsync(type.key);

        currentSavedTypes = currentSavedTypes.filter((saved) => saved.key !== type.key);

        setSavedTypes(currentSavedTypes);
      }

      await updatePolicyMutation.mutateAsync({
        leadDays,
        enabledDeadlineKinds: currentEnabledKinds,
        timeZone,
      });
    } catch (err) {
      setPolicyError(getErrorMessage(err));
    }
  };

  return (
    <BlockWrapper className="flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center gap-[8px] mb-4">
          <IconWrapper variant="default">
            <CalendarClock className="text-primary" size={18} />
          </IconWrapper>

          <p className="text-[16px] text-content-primary font-bold">Przypomnienia o terminach</p>

          {!canManageAlertPolicy && (
            <span className="ml-auto flex items-center gap-1 text-[10px] text-content-secondary">
              <Lock size={12} /> tylko podgląd
            </span>
          )}
        </div>

        <p className="text-[16px] text-content-secondary mb-6">
          {canManageAlertPolicy
            ? 'Ustaw, ile dni przed terminem OC/AC/przeglądu ma powstać powiadomienie.'
            : 'Aktywne ustawienia powiadomień o terminach OC/AC/przeglądu w Twojej firmie.'}
        </p>

        <div className="mb-6">
          <p className="text-[14px] text-content-secondary mb-[10px]">Aktywne progi</p>

          {isPolicyLoading ? (
            <p className="text-[12px] text-content-secondary">Ładowanie…</p>
          ) : leadDays.length > 0 ? (
            <div className="flex items-center gap-4 flex-wrap">
              {[...leadDays]
                .sort((a, b) => b - a)
                .map((day) => (
                  <div
                    key={day}
                    className="shrink-0 bg-info-bg flex gap-[8px] items-center h-[30px] w-fit rounded-[3px] px-[8px]"
                  >
                    <p className="text-[12px] text-dark font-medium">
                      {day === 0 ? 'Dzień terminu' : `${day} ${formatDays(day)}`}
                    </p>

                    {canManageAlertPolicy && (
                      <button
                        type="button"
                        onClick={() => removeSetting(day)}
                        className="cursor-pointer flex items-center justify-center h-[16px] w-[16px] rounded-[3px] bg-primary text-white transition-colors hover:bg-secondary"
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
            </div>
          ) : (
            <div className="bg-bg-section p-[12px] rounded-[3px] w-full border border-icon/40">
              <p className="text-[12px] text-content-secondary leading-normal">
                Brak aktywnych progów. Bez nich Notifications nie będą tworzone.
              </p>
            </div>
          )}
        </div>

        {canManageAlertPolicy && (
          <div className="mb-8">
            <p className="text-[14px] text-content-secondary">
              Dodaj własny próg (0–365 dni przed terminem)
            </p>

            <div className="flex items-center gap-4 max-w-[300px]">
              <Input
                value={newSetting}
                onChange={handleChange}
                name="setting"
                placeholder="np. 30 dni"
                isValidate={false}
              />

              <BoardButton
                className="!h-[45px] !w-[45px] mt-[20px]"
                size="square"
                icon="add"
                disabled={validateAddButton()}
                onClick={addSetting}
              />
            </div>
          </div>
        )}

        <div className="mb-8">
          <p className="text-[14px] text-content-secondary mb-[10px]">Aktywne rodzaje terminów</p>

          <div className="flex items-center gap-3 flex-wrap">
            {types.map((kind) => (
              <DeadlineTypeButton
                key={kind.key}
                type={kind}
                active={enabledKinds.includes(kind.key)}
                onSelect={() => toggleDeadlineKind(kind)}
                onDelete={canManageAlertPolicy ? deleteDeadlineKind : undefined}
                onRename={canManageAlertPolicy ? renameDeadlineKind : undefined}
              />
            ))}
          </div>
        </div>

        {canManageAlertPolicy && (
          <div className="mb-8">
            <p className="text-[14px] text-content-secondary">Dodaj własny rodzaj</p>

            <div className="flex items-center gap-4 max-w-[300px]">
              <Input
                value={newType}
                onChange={(e) => setNewType(e.target.value)}
                name="deadlineKind"
                placeholder="np. Wymiana oleju"
                isValidate={false}
              />

              <BoardButton
                className="!h-[45px] !w-[45px] mt-[20px]"
                size="square"
                icon="add"
                disabled={
                  !newType.trim() ||
                  newType.trim().length > 60 ||
                  types.some((type) => type.label.toLowerCase() === newType.trim().toLowerCase())
                }
                onClick={addDeadlineKind}
              />
            </div>
          </div>
        )}

        {canManageAlertPolicy && (
          <div className="mb-6 max-w-[280px]">
            <p className="text-[14px] text-content-secondary mb-[10px]">
              Strefa czasowa naliczania terminów
            </p>

            <Select
              value={timeZone}
              onChange={(value) => setTimeZone(String(value))}
              options={TIMEZONE_OPTIONS}
            />
          </div>
        )}

        {policyError && <p className="text-[12px] text-alert mt-[12px]">{policyError}</p>}
      </div>

      {canManageAlertPolicy && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-[12px] sm:gap-[16px] mt-auto w-full">
          <BoardButton
            variant="outline"
            size="small"
            onClick={handleResetToDefault}
            disabled={isSaving}
            className="w-full sm:w-auto order-2 sm:order-1"
          >
            Przywróć domyślne
          </BoardButton>

          <BoardButton
            size="small"
            onClick={handleSavePolicy}
            disabled={isSaving}
            className="w-full sm:w-auto order-1 sm:order-2"
          >
            {isSaving ? 'Zapisywanie…' : 'Zapisz ustawienia'}
          </BoardButton>
        </div>
      )}
    </BlockWrapper>
  );
}
