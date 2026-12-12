import { useState, useCallback } from 'react';
import { useToast } from './useToast';

/**
 * State + handlers for the add / edit / delete dialogs of a list page.
 * api: { create, update, remove }   entity: "Farm"   reload: () => void
 */
export function useCrud({ api, entity, reload, nameOf = (r) => `#${r.id}`, onChanged }) {
  const toast = useToast();
  const [form, setForm] = useState(null); // { mode: 'add' | 'edit', row? }
  const [del, setDel] = useState(null);

  const save = useCallback(async (payload) => {
    if (form.mode === 'edit') {
      await api.update(form.row.id, payload);
      toast.success(`${entity} updated`);
    } else {
      await api.create(payload);
      toast.success(`${entity} added`);
    }
    reload?.();
    onChanged?.();
  }, [form, api, entity, reload, toast, onChanged]);

  const remove = useCallback(async () => {
    try {
      await api.remove(del.id);
      toast.success(`${entity} deleted`);
      reload?.();
      onChanged?.();
    } catch (e) {
      toast.error(e.message);
    }
  }, [del, api, entity, reload, toast, onChanged]);

  return {
    form,
    del,
    nameOf,
    entity,
    openAdd: (defaults) => setForm({
      mode: 'add',
      // onClick={crud.openAdd} passes an event; only plain objects are treated as defaults
      defaults: defaults && !defaults.nativeEvent && !defaults.target ? defaults : undefined,
    }),
    openEdit: (row) => setForm({ mode: 'edit', row }),
    closeForm: () => setForm(null),
    askDelete: (row) => setDel(row),
    closeDelete: () => setDel(null),
    save,
    remove,
  };
}
