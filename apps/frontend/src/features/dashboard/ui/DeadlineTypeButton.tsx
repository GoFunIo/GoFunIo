import { useState } from 'react';
import { Check, X } from 'lucide-react';

import { BoardButton } from './BoardButton';
import { DeadlineKindType } from '../types/VehicleDeadlineKindsTypes';

type Props = {
  type: DeadlineKindType;
  active: boolean;
  onSelect: () => void;
  onDelete?: (key: string) => void;
  onRename?: (key: string, label: string) => void;
};

export const DeadlineTypeButton = ({ type, active, onSelect, onDelete, onRename }: Props) => {
  const [isEditing, setIsEditing] = useState(false);
  const [label, setLabel] = useState(type.label);

  const handleRename = () => {
    const trimmedLabel = label.trim();

    if (!trimmedLabel || trimmedLabel === type.label) {
      setLabel(type.label);
      setIsEditing(false);
      return;
    }

    onRename?.(type.key, trimmedLabel);
    setIsEditing(false);
  };

  if (isEditing && onRename) {
    return (
      <div className="flex h-[35px] items-center gap-1 rounded-[3px] border border-primary px-2">
        <input
          value={label}
          maxLength={60}
          onChange={(e) => setLabel(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleRename();

            if (e.key === 'Escape') {
              setLabel(type.label);
              setIsEditing(false);
            }
          }}
          autoFocus
          className="w-[100px] bg-transparent text-xs outline-none"
        />

        <button
          type="button"
          onClick={handleRename}
          className="text-green-600 hover:text-green-700"
          aria-label="Zapisz nazwę"
        >
          <Check size={15} />
        </button>

        <button
          type="button"
          onClick={() => {
            setLabel(type.label);
            setIsEditing(false);
          }}
          className="text-gray-500 hover:text-alert"
          aria-label="Anuluj edycję"
        >
          <X size={15} />
        </button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1">
      <BoardButton
        size="small"
        variant={active ? 'default' : 'outline'}
        onClick={onSelect}
        actions={
          !type.builtIn && onDelete && onRename
            ? {
                onEdit: () => setIsEditing(true),
                onDelete: () => onDelete(type.key),
              }
            : undefined
        }
      >
        {type.label}
      </BoardButton>
    </div>
  );
};
