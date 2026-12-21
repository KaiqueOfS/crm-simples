#!/usr/bin/env bash
# Backup diário do banco do Orbis CRM (docker-compose).
# Uso: ./scripts/backup.sh   (rode a partir da pasta do projeto, onde está o .env)
# Agende no servidor, por exemplo: 0 3 * * * cd /caminho/do/projeto && ./scripts/backup.sh
#
# Mantém os últimos 30 dias (prazo prometido no Aviso de Privacidade para
# descartar cópias de contas excluídas). Copie a pasta de backups também para
# FORA do servidor (outro provedor ou armazenamento em nuvem) — backup que
# fica só na mesma máquina não protege contra perda da máquina.
set -euo pipefail

set -a; source .env; set +a
DESTINO="${BACKUP_DIR:-./backups}"
DIAS="${BACKUP_RETENCAO_DIAS:-30}"
ARQUIVO="$DESTINO/crm_$(date +%Y-%m-%d_%H%M).sql.gz"

mkdir -p "$DESTINO"
umask 077
docker exec orbis-mysql sh -c "mysqldump -u root -p\"$DB_ROOT_PASSWORD\" --single-transaction --no-tablespaces \"$DB_NAME\"" \
  | gzip > "$ARQUIVO"
find "$DESTINO" -name 'crm_*.sql.gz' -mtime +"$DIAS" -delete
echo "Backup criado: $ARQUIVO"
