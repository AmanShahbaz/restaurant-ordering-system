// Shared schema options: send "id" to the browser instead of Mongo's "_id".
export const schemaOptions = {
  timestamps: true,
  toJSON: {
    transform(doc, json) {
      json.id = String(json._id);
      delete json._id;
      delete json.__v;
      delete json.passwordHash;
      return json;
    },
  },
};
