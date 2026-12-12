import FormModal from './FormModal';
import { ConfirmDialog } from './Modal';

/** Renders the add/edit form and the delete confirmation for a useCrud() instance. */
export default function CrudDialogs({ crud, fields, initial, size, notes, deleteMessage }) {
  const { form, del } = crud;
  return (
    <>
      {form && (
        <FormModal
          title={form.mode === 'edit' ? `Edit ${crud.entity.toLowerCase()}` : `Add ${crud.entity.toLowerCase()}`}
          fields={typeof fields === 'function' ? fields(form.mode, form.row) : fields}
          initial={form.mode === 'edit' ? (initial ? initial(form.row) : form.row) : (form.defaults || {})}
          onSubmit={crud.save}
          onClose={crud.closeForm}
          submitLabel={form.mode === 'edit' ? 'Save changes' : `Add ${crud.entity.toLowerCase()}`}
          size={size}
          notes={typeof notes === 'function' ? notes(form.mode, form.row) : notes}
        />
      )}
      {del && (
        <ConfirmDialog
          title={`Delete ${crud.entity.toLowerCase()}?`}
          danger
          confirmLabel="Delete"
          message={deleteMessage ? deleteMessage(del) : (
            <p>
              <strong>{crud.nameOf(del)}</strong> will be permanently deleted. This cannot be undone.
              If other records depend on it, the backend will refuse and tell you why.
            </p>
          )}
          onConfirm={crud.remove}
          onClose={crud.closeDelete}
        />
      )}
    </>
  );
}
