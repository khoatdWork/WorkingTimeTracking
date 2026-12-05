import { DurableObject } from "cloudflare:workers";
import worker, { deliver, initializeReminders, updateReminder } from "./worker.mjs";

export class OfficeReminders extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    initializeReminders(this.sql);
  }
  update(uid, body, now) {
    updateReminder(this.sql, uid, body, now);
  }
  remove(uid, endpoint) {
    this.sql.exec("DELETE FROM reminders WHERE uid = ? AND endpoint = ?", uid, endpoint);
  }
  sendDue() {
    return deliver(this.sql, this.env, Date.now());
  }
}

export default worker;
