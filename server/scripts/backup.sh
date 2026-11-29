set -eu

if [ "${BACKUP_ENABLED:-false}" != "true" ]; then
  exit 0
fi

dir="${BACKUP_DIR:-/backups}"
mkdir -p "$dir/tombstones"

while true; do
  stamp=$(date -u +%Y%m%dT%H%M%SZ)
  pg_dump --format=custom --dbname="$DATABASE_URL" --file="$dir/guantera-$stamp.dump.partial"
  mv "$dir/guantera-$stamp.dump.partial" "$dir/guantera-$stamp.dump"
  find "$dir" -maxdepth 1 -name 'guantera-*.dump' -mmin +43190 -delete
  find "$dir" -maxdepth 1 -name 'guantera-*.dump.partial' -mmin +43190 -delete
  find "$dir/tombstones" -type f -mmin +43190 -delete
  sleep 86400
done
