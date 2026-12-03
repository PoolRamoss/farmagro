#!/bin/sh
# Loads the MongoDB seed (recreates the collections of farmagro_s4).
set -eu
: "${MONGO_ADMIN_PASSWORD:?MONGO_ADMIN_PASSWORD is required}"
URI="mongodb://${MONGO_ADMIN_USER:-root}:${MONGO_ADMIN_PASSWORD}@${MONGO_HOST:-mongodb}:27017/admin?authSource=admin"
echo "MongoDB: loading farmagro_mongodb.js into ${MONGO_HOST:-mongodb}..."
mongosh "$URI" --quiet --file /seed/farmagro_mongodb.js
echo "MongoDB: done."
