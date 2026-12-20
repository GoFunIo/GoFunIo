import { SubmitHandler, useForm, Resolver, Controller, useFieldArray } from 'react-hook-form';
import { yupResolver } from '@hookform/resolvers/yup';
import classNames from 'classnames';
import { useState } from 'react';

import { AddVehicleFormData, AddVehicleSchema } from '../lib/formValidationRules';
import { Input } from '@/components/ui/Input';
import { BoardButton } from '../ui/BoardButton';
import { useCreateVehicle, useUpdateVehicle } from '../hooks/vehicles.hooks';
import { VehicleData } from '@/features/dashboard/types';
import { getErrorMessage } from '@/utils/getErrorMessage';
import { withTransform, toUpperCaseNoSpaces, capitalizeWords } from '@/utils/formFieldTransforms';
import { FormDatePicker } from '../ui/FormDatePicker';
import { FUEL_OPTIONS } from '../constants/fuelOptions';
import { FormSelect, SelectOption } from '../ui/FormSelect';
import { LoadingIcon } from '@/components/ui/LoadingIcon';
import { InputVIN } from '../ui/InputVIN';
import { useDeadlinesKinds } from '../hooks/vehicleDeadlineKinds.hooks';
import { Select } from '../ui/Select';

type FormProps = {
  className?: string;
  initialData?: VehicleData;
  isRenewalMode?: boolean;
  onClose: () => void;
};

type SelectValue = string | number | null;

const mapInitialDataToForm = (data?: Partial<VehicleData>): AddVehicleFormData => {
  return {
    brand: data?.brand ?? '',
    model: data?.model ?? '',
    customDeadlines:
      data?.customDeadlines?.map(({ kindId, date }) => ({
        kindId,
        date,
      })) ?? [],
    registrationNumber: data?.registrationNumber ?? '',
    productionYear: data?.productionYear != null ? String(data.productionYear) : undefined,
    fuelType: data?.fuelType ?? undefined,
    vin: data?.vin ?? undefined,
    currentMileage: data?.currentMileage ?? undefined,
    purchaseDate: data?.purchaseDate ?? undefined,
    ocExpiry: data?.ocExpiry ?? undefined,
    acExpiry: data?.acExpiry ?? undefined,
    technicalInspectionExpiry: data?.technicalInspectionExpiry ?? undefined,
    notes: data?.notes ?? undefined,
  };
};

export const AddVehicleForm = ({
  className,
  onClose,
  initialData,
  isRenewalMode = false,
}: FormProps) => {
  const isEditMode = !!initialData?.id;

  const createVehicleMutation = useCreateVehicle();
  const updateVehicleMutation = useUpdateVehicle();

  const { data: deadlinesTypes } = useDeadlinesKinds();

  const loading = isEditMode ? updateVehicleMutation.isPending : createVehicleMutation.isPending;

  const [isLoadingVIN, setIsLoadingVIN] = useState(false);
  const [selectedDeadlineKind, setSelectedDeadlineKind] = useState<SelectValue>('');

  const {
    register,
    setError,
    clearErrors,
    setValue,
    getValues,
    control,
    formState: { errors },
    handleSubmit,
    reset,
  } = useForm<AddVehicleFormData>({
    resolver: yupResolver(AddVehicleSchema) as Resolver<AddVehicleFormData>,
    reValidateMode: 'onChange',
    mode: 'onTouched',
    shouldFocusError: false,
    defaultValues: mapInitialDataToForm(initialData),
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'customDeadlines',
  });

  const availableDeadlineTypes: SelectOption[] =
    deadlinesTypes
      ?.filter((item) => !item.builtIn && !fields.some((field) => field.kindId === item.key))
      .map((item) => ({
        id: item.key,
        value: item.key,
        label: item.label,
      })) ?? [];

  const handleAddDeadline = (value: SelectValue) => {
    if (value === null || value === '') return;

    const selectedType = deadlinesTypes?.find((item) => item.key === value && !item.builtIn);

    if (!selectedType) return;

    append({
      kindId: selectedType.key,
      date: '',
    });

    setSelectedDeadlineKind('');
  };

  const onSubmit: SubmitHandler<AddVehicleFormData> = async (data) => {
    clearErrors('root');

    try {
      if (isEditMode && initialData?.id) {
        await updateVehicleMutation.mutateAsync({
          id: String(initialData.id),
          form: data,
        });
      } else {
        await createVehicleMutation.mutateAsync(data);
      }

      if (!isEditMode) {
        reset();
      }

      onClose();
    } catch (err) {
      setError('root', {
        type: 'server',
        message: getErrorMessage(err),
      });
    }
  };

  const inputStyles = '!text-[14px] !placeholder:text-[12px]';

  return (
    <form onSubmit={handleSubmit(onSubmit)} className={classNames('w-full relative', className)}>
      {isLoadingVIN && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-white/60">
          <LoadingIcon size={36} className="text-primary" />
        </div>
      )}

      {errors.root?.message && (
        <p className="text-center text-[14px] font-medium text-alert mb-4">{errors.root.message}</p>
      )}

      <div className="mb-3">
        <InputVIN
          control={control}
          register={register}
          getValues={getValues}
          setValue={setValue}
          setError={setError}
          clearErrors={clearErrors}
          onLoadingChange={setIsLoadingVIN}
          error={errors.vin?.message}
          disabled={isRenewalMode || loading}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-3">
        <Input
          label="Marka *"
          placeholder="Podaj markę samochodu"
          error={errors.brand?.message}
          className={inputStyles}
          {...withTransform(register('brand'), capitalizeWords)}
          onFocus={() => clearErrors('brand')}
          disabled={isRenewalMode || loading}
        />

        <Input
          label="Model *"
          placeholder="Podaj model samochodu"
          error={errors.model?.message}
          className={inputStyles}
          {...withTransform(register('model'), capitalizeWords)}
          onFocus={() => clearErrors('model')}
          disabled={isRenewalMode || loading}
        />

        <Input
          label="Rok Produkcji"
          placeholder="Np. 2024"
          type="number"
          error={errors.productionYear?.message}
          className={inputStyles}
          {...register('productionYear')}
          disabled={isRenewalMode || loading}
        />

        <FormSelect
          control={control}
          name="fuelType"
          label="Rodzaj paliwa"
          options={FUEL_OPTIONS}
          placeholder="Wybierz rodzaj paliwa"
          error={errors.fuelType?.message}
          disabled={isRenewalMode || loading}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
        <Input
          label="Nr Rejestracyjny *"
          placeholder="Np. WA12345"
          error={errors.registrationNumber?.message}
          className={inputStyles}
          {...withTransform(register('registrationNumber'), toUpperCaseNoSpaces)}
          onFocus={() => clearErrors('registrationNumber')}
          disabled={isRenewalMode || loading}
        />

        <Controller
          name="currentMileage"
          control={control}
          render={({ field }) => (
            <Input
              label="Aktualny przebieg (km)"
              placeholder="Podaj liczbę km"
              inputMode="decimal"
              type="text"
              error={errors.currentMileage?.message}
              className={inputStyles}
              value={field.value ?? ''}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, '');
                field.onChange(value === '' ? undefined : Number(value));
              }}
              disabled={isRenewalMode || loading}
            />
          )}
        />

        <FormDatePicker
          control={control}
          name="purchaseDate"
          label="Data zakupu"
          error={errors.purchaseDate?.message}
          disabled={isRenewalMode || loading}
          maxDate
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
        <FormDatePicker
          control={control}
          name="technicalInspectionExpiry"
          label="Ważność przeglądu"
          error={errors.technicalInspectionExpiry?.message}
          disabled={loading}
        />

        <FormDatePicker
          control={control}
          name="ocExpiry"
          label="Ważność OC"
          error={errors.ocExpiry?.message}
          disabled={loading}
        />

        <FormDatePicker
          control={control}
          name="acExpiry"
          label="Ważność AC"
          error={errors.acExpiry?.message}
          disabled={loading}
        />
      </div>

      <div className="mt-4 flex flex-col gap-3">
        <div className="flex flex-col gap-1">
          <label
            className={classNames('text-[14px] font-medium text-content-secondary mb-[4px]', {
              'opacity-60 select-none pointer-events-none': isRenewalMode,
            })}
          >
            Dodaj własny typ powiadomienia
          </label>

          <Select
            options={availableDeadlineTypes}
            value={selectedDeadlineKind}
            onChange={handleAddDeadline}
            placeholder={
              availableDeadlineTypes.length
                ? 'Wybierz rodzaj powiadomienia'
                : 'Wszystkie typy zostały dodane'
            }
            className="w-full !h-[45px]"
            disabled={isRenewalMode || loading || availableDeadlineTypes.length === 0}
          />
        </div>

        {fields.map((field, index) => {
          const deadlineType = deadlinesTypes?.find((item) => item.key === field.kindId);

          return (
            <div key={field.id} className="flex items-end gap-3">
              <div className="flex-1">
                <FormDatePicker
                  control={control}
                  name={`customDeadlines.${index}.date`}
                  label={deadlineType?.label ?? 'Własny typ'}
                  disabled={loading}
                />
              </div>

              <BoardButton
                type="button"
                variant="outline"
                size="medium"
                className="!w-auto !px-4 !h-[45px] shrink-0"
                onClick={() => remove(index)}
                disabled={loading}
              >
                Usuń
              </BoardButton>
            </div>
          );
        })}
      </div>

      <div
        className={classNames('flex flex-col gap-1 transition-opacity mt-4', {
          'opacity-60 select-none pointer-events-none': isRenewalMode,
        })}
      >
        <label className="text-[14px] font-medium text-content-secondary mb-[8px]">Notatki</label>

        <textarea
          className={classNames(
            'w-full rounded-[7px] px-[16px] py-[12px] border text-[14px] focus:border-info custom-transition outline-none focus:ring-0 bg-white dark:bg-bg-card text-content-primary dark:text-white placeholder:text-icon min-h-[50px] resize-none',
            errors.notes?.message ? 'border-alert' : 'border-icon',
          )}
          placeholder="Dodatkowe informacje o pojeździe...."
          {...register('notes')}
          disabled={loading}
        />

        {errors.notes?.message && (
          <p className="text-[10px] text-alert mt-1 text-right font-medium">
            {errors.notes.message}
          </p>
        )}
      </div>

      <div className="flex justify-end gap-4 pt-4 border-t border-gray-100 mt-6">
        <BoardButton
          type="button"
          variant="outline"
          size="medium"
          className="!w-[120px] sm:!w-[140px]"
          onClick={onClose}
          disabled={loading}
        >
          Anuluj
        </BoardButton>

        <BoardButton
          type="submit"
          variant="default"
          size="medium"
          className="!w-[120px] sm:!w-[140px]"
          disabled={loading || isLoadingVIN}
        >
          {isEditMode ? 'Zapisz' : 'Dodaj'}
        </BoardButton>
      </div>
    </form>
  );
};
