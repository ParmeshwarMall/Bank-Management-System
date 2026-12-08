import { Dialog, rupees } from "./AdminKit";

// "Is this the right person?" step shown before any money is sent.
// receiver comes from the server: { displayName, accountEnd, username }.
export default function ConfirmTransfer({ receiver, amount, remarks, busy, onConfirm, onCancel }) {
  return (
    <Dialog title="Check before you send" onClose={onCancel}>
      <dl className="ad-dl ad-confirm">
        <div className="is-full">
          <dt>You are sending</dt>
          <dd className="ad-confirm-amount">{rupees(amount)}</dd>
        </div>
        <div>
          <dt>To</dt>
          <dd>{receiver.displayName}</dd>
        </div>
        <div>
          <dt>Account</dt>
          <dd>
            {receiver.accountEnd ? `ending ${receiver.accountEnd}` : receiver.username}
          </dd>
        </div>
        {remarks && (
          <div className="is-full">
            <dt>Remarks</dt>
            <dd>{remarks}</dd>
          </div>
        )}
      </dl>
      <p className="ad-confirm-note">
        Money sent to the wrong person cannot be taken back by you. Make sure
        the name looks right.
      </p>
      <div className="ad-modal-actions">
        <button type="button" className="ad-btn ad-btn-outline" onClick={onCancel} disabled={busy}>
          Cancel
        </button>
        <button type="button" className="ad-btn ad-btn-primary" onClick={onConfirm} disabled={busy} autoFocus>
          {busy ? "Sending..." : "Confirm and send"}
        </button>
      </div>
    </Dialog>
  );
}
