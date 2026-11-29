set -eu

file="${1:-}"

case "$file" in
  *.dump) ;;
  *)
    echo "La copia tiene que ser un archivo .dump: sh /scripts/restore.sh /backups/guantera-AAAAMMDDTHHMMSSZ.dump" >&2
    exit 1
    ;;
esac

if [ ! -f "$file" ]; then
  echo "No existe la copia $file" >&2
  exit 1
fi

dir="${BACKUP_DIR:-/backups}"

pg_restore --clean --if-exists --single-transaction --no-owner --dbname="$DATABASE_URL" "$file"

ids=""
if [ -d "$dir/tombstones" ]; then
  ids=$(ls -1 "$dir/tombstones" | paste -sd, -)
fi

printf '%s\n' "DELETE FROM accounts WHERE id = ANY(:'ids'::uuid[]);" | psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -v ids="{$ids}"
