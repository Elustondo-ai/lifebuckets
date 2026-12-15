"""The audit manager (05's ADR-05 and page 30): one record per Google call a member's grant makes, or refuses.

A record holds the member's regId, the operation's kind, the file ID it named and the outcome, with the time. It never
holds content: no name, no cell value, no text, no token. `outside_root` and `operation_not_allowed` are flagged, so a
refused reach beyond the root shows. Close account deletes a member's records with the membership (05's page 25).
"""
import logging
import time

LOG = logging.getLogger("lifebuckets.gwi")
AUDIT = "audit"
FLAGGED = {"outside_root", "operation_not_allowed"}


class AuditManager:
    """Records into the links database's `audit` collection through `docs`, and writes one log line per call with the
    kind and outcome only. A failure to record never blocks the call: the log line still carries it."""

    def __init__(self, docs, clock=time.time):
        self.docs, self.clock = docs, clock

    async def record(self, reg_id, kind, file_id, outcome, identity=None):
        """`identity` is "member" or "account" (SPRINT-013's routing, S013-AC05), when a Google call was made."""
        LOG.info("gwi kind=%s outcome=%s%s%s", kind, outcome, f" identity={identity}" if identity else "",
                 " flagged" if outcome in FLAGGED else "")
        entry = {"regId": reg_id, "kind": kind, "fileId": file_id, "outcome": outcome, "at": self.clock(),
                 "flagged": outcome in FLAGGED, **({"identity": identity} if identity else {})}
        try:
            await self.docs.add(AUDIT, entry)
        except Exception:
            LOG.info("gwi kind=%s outcome=audit_unavailable", kind)

    async def for_member(self, reg_id):
        return [entry for _, entry in await self.docs.where(AUDIT, "regId", reg_id)]
