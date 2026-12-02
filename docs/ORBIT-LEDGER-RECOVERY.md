# Ledger recovery

Manual entries and stopped timers must persist their exact draft and ID in account-scoped session storage before calling the existing idempotent write. A failed or ambiguous write retains the draft across navigation/reload in the same tab. Only verified success clears it. A timer exceeding the valid duration is not frozen as a submitted record. Closing a tab or clearing browser storage can still remove a session; this is not a background sync or cross-device draft store. No production writes or Classic changes.
