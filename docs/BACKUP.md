# Backup e restauração

**Requisitos do checklist: 31 (backup) e 33 (recuperação).**

## Rotina
- `scripts/backup.sh` faz um dump compactado do MySQL e apaga cópias com mais de 30 dias
  (esse prazo é o que o Aviso de Privacidade promete para contas excluídas).
- Agendar no servidor (cron), uma vez por dia, de madrugada.
- **Copiar a pasta `backups/` para fora do servidor** (outro provedor/nuvem). Sem isso, perder a máquina é perder tudo.
- Os arquivos contêm dados pessoais: ficam com permissão só do dono (`umask 077`) e, se saírem do servidor, devem ir para um destino com acesso restrito.

## Restaurar
```bash
gunzip -c backups/crm_AAAA-MM-DD_HHMM.sql.gz | docker exec -i orbis-mysql \
  sh -c 'mysql -u root -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE"'
```
Teste a restauração em um ambiente separado pelo menos uma vez por trimestre — backup que nunca foi restaurado não é garantia.

## Pendente de decisão do dono
- Onde guardar a cópia externa (provedor e custo).
- Se o provedor do banco gerenciado já oferece backup automático, ele pode substituir o script (conferir prazo de retenção).
