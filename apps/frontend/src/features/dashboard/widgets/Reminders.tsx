import { DeadlineKind, VehicleDeadlineAlert } from '../types';
import {
  CalendarCheck,
  CalendarCog,
  LucideIcon,
  ShieldAlert,
  ShieldCheck,
  TriangleAlert,
} from 'lucide-react';
import { getAlertBadgeLabel, getAlertVariant } from '@/utils/formatDeadline';
import classNames from 'classnames';
import { BoardButton } from '../ui/BoardButton';
import { EmptyPlaceholder } from './EmptyPlaceholder';

type Props = {
  alerts: VehicleDeadlineAlert[];
  onRenewCar: (vehicleId: string) => void;
};

const activityIcons: Partial<Record<DeadlineKind, LucideIcon>> = {
  TECHNICAL_INSPECTION: CalendarCog,
  AC: ShieldCheck,
  OC: ShieldAlert,
};

export const Reminders = ({ alerts, onRenewCar }: Props) => {
  if (alerts.length === 0) {
    return (
      <EmptyPlaceholder
        title="Brak pilnych alertów"
        className="bg-bg-card min-h-[250px]"
        icon={<CalendarCheck size={24} className="text-primary" />}
      />
    );
  }

  return (
    <>
      <div className="flex flex-col gap-4">
        {alerts.map((item) => {
          const Icon = activityIcons[item.deadlineKind] ?? CalendarCheck;
          const variant = getAlertVariant(item.daysRemaining, item.overdue);
          const badgeText = getAlertBadgeLabel(item.daysRemaining, item.overdue);
          console.log(item);
          return (
            <div
              key={item.alertKey}
              className={classNames(
                'flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6 p-5 border-l-[5px] rounded-[7px] transition-colors shadow-sm',
                {
                  'border-l-alert': variant === 'alert',
                  'border-l-warning': variant === 'warning',
                  'border-l-info': variant === 'info',
                },
                item.overdue ? 'bg-alert-bg dark:bg-bg-card' : 'bg-bg-card',
              )}
            >
              <div className="flex items-center gap-4">
                <div
                  className={classNames(
                    'w-[40px] h-[40px] rounded-[6px] flex items-center justify-center shrink-0',
                    {
                      'bg-alert-bg-icon text-alert': variant === 'alert',
                      'bg-warning-bg-icon text-warning': variant === 'warning',
                      'bg-info-bg-icon text-info': variant === 'info',
                    },
                  )}
                >
                  <Icon size={20} />
                </div>

                <div className="flex flex-col gap-0.5">
                  <p className="text-[14px] text-content-primary font-bold">
                    {item.vehicle.brand} {item.vehicle.model}
                    <span className="text-[14px] text-content-secondary font-normal">
                      {' · '}
                      {item.vehicle.registrationNumber}
                    </span>
                  </p>
                  <p className="text-[12px] text-content-secondary">
                    {item.deadlineLabel}
                    {item.overdue ? ' termin minął' : ' termin mija'}{' '}
                    <span className="font-medium">{item.deadlineDate}</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-col min-[425px]:flex-row min-[425px]:items-center gap-3 shrink-0 justify-start sm:justify-end">
                {item.overdue && <TriangleAlert className="text-alert shrink-0" size={25} />}

                <span
                  className={classNames(
                    'text-[12px] font-semibold text-white rounded-[3px] h-[35px] min-w-30 px-3 flex items-center justify-center shrink-0 tracking-wide',
                    {
                      'bg-alert': variant === 'alert',
                      'bg-warning': variant === 'warning',
                      'bg-info': variant === 'info',
                    },
                  )}
                >
                  {badgeText}
                </span>

                <BoardButton
                  onClick={() => onRenewCar(item.vehicleId)}
                  size="small"
                  variant="default"
                  icon="refresh"
                >
                  Odnów
                </BoardButton>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
};
