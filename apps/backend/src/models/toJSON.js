/** Shared toJSON: expose `id`, hide `_id`, `__v` and any listed internal fields. */
export function cleanJSON(hidden = []) {
  return {
    virtuals: true,
    versionKey: false,
    transform(doc, ret) {
      ret.id = String(ret._id);
      delete ret._id;
      for (const key of hidden) delete ret[key];
      return ret;
    },
  };
}
