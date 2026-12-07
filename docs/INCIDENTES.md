# Plano de resposta a incidentes de segurança

**Requisitos do checklist: 34, 35 (e LGPD art. 48).**

Incidente = acesso indevido, vazamento, perda ou alteração não autorizada de dados pessoais.

## 1. Conter (primeiras horas)
- Trocar `JWT_SECRET` (invalida todos os tokens) e as senhas do banco; reiniciar o serviço.
- Se for conta específica: bloquear/excluir a conta suspeita.
- Se for falha no código ou dependência: tirar o serviço do ar ou publicar a correção imediatamente.
- **Guardar evidências**: logs do período, horários, o que foi acessado. Não apagar nada antes de copiar.

## 2. Avaliar
- Que dados foram afetados (contas, clientes, agendamentos) e de quantas pessoas?
- Há risco ou dano relevante para os titulares (ex.: telefone e e-mail expostos)?

## 3. Comunicar (se houver risco ou dano relevante)
- Avisar os **usuários afetados** em linguagem clara: o que aconteceu, quais dados, o que fazemos, o que eles podem fazer.
- Comunicar à **ANPD** em prazo razoável (a regulamentação fala em 3 dias úteis) pelo formulário no site da ANPD.
- Quando o CRM for vendido: avisar também o **cliente controlador**, conforme o contrato.

## 4. Corrigir e aprender
- Corrigir a causa, não só o sintoma; incluir um teste que impeça repetir.
- Registrar o incidente (data, causa, impacto, ações) em `docs/incidentes/AAAA-MM-DD.md`.

## Contatos
- Responsável: Kaique Oliveira Fernandes Soares.
- Canal dos titulares: WhatsApp (11) 96588-2132.
