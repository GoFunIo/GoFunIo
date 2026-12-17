import { useMemo, useState } from 'react';
import { VehicleData } from '@/features/dashboard/types';
import { BoardButton } from '@/features/dashboard/ui/BoardButton';
import { useVehicles } from '@/features/dashboard/hooks/vehicles.hooks';
import { useAllVehicleAlerts } from '@/features/dashboard/hooks/useVehicleAlerts';
import { Select } from '@/features/dashboard/ui/Select';
import { LoadingIcon } from '@/components/ui/LoadingIcon';
import { useVehiclesModal } from '../hooks/useVehiclesModal';
import {
  useCreateDeadlineKind,
  useDeadlinesKinds,
  useDeleteDeadlineKind,
  useRenameDeadlineKind,
} from '../hooks/vehicleDeadlineKinds.hooks';
import { Reminders } from './Reminders';
import { Input } from '@/components/ui/Input';
import { DeadlineTypeButton } from '../ui/DeadlineTypeButton';

export function DeadlineAlertsSection() {
  const { data: deadlinesTypes } = useDeadlinesKinds();
  const { data: vehiclesResponse } = useVehicles();
  const deleteMutation = useDeleteDeadlineKind();
  const renameMutation = useRenameDeadlineKind();
  const { openModal: openVehicleModal, VehiclesModal } = useVehiclesModal();

  const [newDeadlineKind, setNewDeadlineKind] = useState<string>('');
  const [selectedCarId, setSelectedCarId] = useState<string | null>(null);
  const [filterType, setFilterType] = useState<string>('all');
  const [overdueOnly, setOverdueOnly] = useState(false);
  const vehicles: VehicleData[] = vehiclesResponse?.items ?? [];

  const createDeadlineKindMutation = useCreateDeadlineKind();

  const carOptions = useMemo(
    () =>
      vehicles.map((car) => ({
        id: car.id,
        label: `${car.brand} ${car.model} · ${car.registrationNumber}`,
        value: car.id,
      })),
    [vehicles],
  );

  const alertsParams = useMemo(() => {
    const params: { vehicleId?: string; overdue?: boolean; limit: number } = { limit: 50 };
    if (selectedCarId) params.vehicleId = selectedCarId;
    if (overdueOnly) params.overdue = true;

    return params;
  }, [selectedCarId, overdueOnly]);

  const {
    items: alerts,
    isPending: isAlertsPending,
    hasNextPage,
    isFetchingNextPage,
    fetchNextPage,
  } = useAllVehicleAlerts(alertsParams);

  const activeReminders = useMemo(() => {
    if (filterType === 'all') return alerts;

    return alerts.filter((item) => item.deadlineKind === filterType);
  }, [alerts, filterType]);

  const handleRenewCar = (vehicleId: string) => {
    const vehicle = vehicles.find((vehicle) => vehicle.id === vehicleId);

    if (vehicle) {
      openVehicleModal('renew_car', vehicle);
    }
  };

  const handleCreateDeadlineKind = () => {
    const label = newDeadlineKind.trim();

    if (!label) return;

    createDeadlineKindMutation.mutate(
      { label },
      {
        onSuccess: () => {
          setNewDeadlineKind('');
        },
      },
    );
  };

  const handleDelete = (key: string) => {
    deleteMutation.mutate(key);
  };

  const handleRename = (key: string, label: string) => {
    renameMutation.mutate({
      id: key,
      formData: { label },
    });
  };

  return (
    <>
      <div className="flex flex-col gap-6 items-start mb-6">
        <div className="flex sm:flex-row flex-col sm:items-center flex-wrap gap-3">
          <h2 className="flex-1 text-[14px] font-bold text-content-primary mr-3">
            Dodaj własny typ:
          </h2>
          <div className="max-w-[350px]">
            <Input
              placeholder="Twój typ"
              onlyInput={true}
              className="!min-h-[35px]"
              value={newDeadlineKind}
              onChange={(e) => setNewDeadlineKind(e.target.value)}
            />
          </div>
          <div className="flex gap-3 flex-wrap">
            <BoardButton
              size="small"
              variant="outline"
              onClick={handleCreateDeadlineKind}
              disabled={!newDeadlineKind.trim() || createDeadlineKindMutation.isPending}
            >
              Dodaj
            </BoardButton>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-3">
          <h2 className="text-[14px] font-bold text-content-primary mr-3">Typ:</h2>
          <div className="flex gap-3 flex-wrap">
            <BoardButton
              size="small"
              variant={filterType === 'all' ? 'default' : 'outline'}
              onClick={() => setFilterType('all')}
            >
              Wszystkie
            </BoardButton>

            {(deadlinesTypes ?? []).map((type) => (
              <DeadlineTypeButton
                key={type.key}
                type={type}
                active={filterType === type.key}
                onSelect={() => setFilterType(type.key)}
                onDelete={handleDelete}
                onRename={handleRename}
              />
            ))}
          </div>

          <BoardButton
            size="small"
            variant={overdueOnly ? 'default' : 'outline'}
            onClick={() => setOverdueOnly((prev) => !prev)}
            className="sm:ml-[12px]"
          >
            Tylko przeterminowane
          </BoardButton>
        </div>

        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-0 justify-end sm:w-fit w-full">
          <h2 className="text-[14px] font-bold text-content-primary mr-4 ">Pojazd:</h2>
          <Select
            value={selectedCarId ?? ''}
            onChange={(value) => setSelectedCarId(value ? String(value) : null)}
            placeholder="-- Wszystkie pojazdy --"
            options={carOptions}
            className="sm:min-w-[320px] "
          />
        </div>
      </div>

      <div>
        {isAlertsPending ? (
          <LoadingIcon className="m-auto my-6" />
        ) : (
          <>
            <Reminders alerts={activeReminders} onRenewCar={handleRenewCar} />

            {hasNextPage && (
              <div className="flex justify-center mt-6">
                <BoardButton
                  variant="outline"
                  size="small"
                  onClick={() => fetchNextPage()}
                  disabled={isFetchingNextPage}
                >
                  {isFetchingNextPage ? 'Ładowanie…' : 'Załaduj więcej'}
                </BoardButton>
              </div>
            )}
          </>
        )}
      </div>

      {VehiclesModal}
    </>
  );
}
