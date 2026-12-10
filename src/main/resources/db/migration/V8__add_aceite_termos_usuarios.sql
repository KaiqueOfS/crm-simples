-- LGPD: registra quando e qual versão dos Termos de Uso / Aviso de Privacidade
-- o usuário aceitou no cadastro. Contas anteriores ficam com NULL (aceite não
-- registrado) e devem aceitar na próxima oportunidade.
ALTER TABLE usuarios ADD COLUMN aceite_termos_em TIMESTAMP NULL;
ALTER TABLE usuarios ADD COLUMN versao_termos VARCHAR(20) NULL;
