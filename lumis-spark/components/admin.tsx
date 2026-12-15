import { deleteRow, toggleRow } from "@/app/actions/admin";
import { ConfirmButton } from "./ConfirmButton";

export function RowActions({ table, id, on, onLabel, offLabel, remove = true }: { table: string; id: string; on?: boolean; onLabel?: string; offLabel?: string; remove?: boolean }) {
  return (
    <div className="flex gap-3 text-sm">
      {on !== undefined && <form action={toggleRow}><input type="hidden" name="table" value={table} /><input type="hidden" name="id" value={id} /><input type="hidden" name="value" value={String(!on)} /><button className="underline">{on ? onLabel : offLabel}</button></form>}
      {remove && <form action={deleteRow}><input type="hidden" name="table" value={table} /><input type="hidden" name="id" value={id} /><ConfirmButton message="Delete this? This cannot be undone.">Delete</ConfirmButton></form>}
    </div>
  );
}
