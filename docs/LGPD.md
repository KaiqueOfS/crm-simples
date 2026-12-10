# LGPD e conformidade — estado do CRM

Mapeia o checklist dos 40 requisitos ao que existe no projeto. Não é parecer jurídico.

## Feito
| Req. | O quê |
|---|---|
| 10 | `npm audit` limpo e Maven atualizado; restam 3 avisos do Spring Framework, só corrigidos na linha 7 (recursos não usados). Sem Dependabot nem auditoria no CI |
| 1, 3 | Senha com BCrypt; JWT com segredo ≥ 32 caracteres e expiração de 24 h |
| 4 | Cabeçalhos de segurança no backend: CSP, HSTS, X-Frame-Options, Referrer-Policy, Permissions-Policy |
| 8, 9 | Limite de tentativas no login (IP e e-mail) e no cadastro (por IP) |
| 6, 7 | Dados isolados por usuário; teste automático prova que um usuário não acessa dados de outro |
| 11, 12 | Aviso de Privacidade (`/privacidade`) e Termos de Uso (`/termos`) |
| 15 | Aceite obrigatório no cadastro, com data e versão registradas (`usuarios.aceite_termos_em`, `versao_termos`) |
| 17, 18, 19 | Baixar os próprios dados (JSON) e excluir a conta com todos os dados, no perfil |
| 32 | Logs sem e-mail do usuário (só o id) |
| 38 | Banco com usuário próprio da aplicação, sem root; senha do root separada |
| 31, 33, 34, 35 | `docs/BACKUP.md` e `docs/INCIDENTES.md` (rotina e plano escritos; falta agendar e escolher destino externo) |

## Outros itens
| Req. | Situação |
|---|---|
| 2 | Controle de acesso: APIs exigem token e cada conta só vê os próprios dados. Não há perfis de permissão |
| 27 | A página inicial só anuncia funções que existem; sem preço, depoimento ou promessa de resultado |
| 29 | Bibliotecas e fontes com licenças abertas (MIT, ISC, Apache, BSD, OFL, EPL, LGPL; driver MySQL em GPL). **Falta:** avisos de terceiros e licença do projeto |
| 30 | O produto não usa inteligência artificial (informado em `/fornecedor`) |
| 36 | Testes automáticos de isolamento, acesso, cabeçalhos, limite de login e proxy. **Falta:** teste de invasão |
| 37 | Mudanças entram por pull request. **Falta:** revisão por outra pessoa |
| 39 | Dependências conferidas manualmente. **Falta:** rotina automática |
| 40 | **Falta** auditoria formal (LGPD, CDC, Marco Civil). O art. 15 do Marco Civil pede guarda de registros de acesso por 6 meses, que o app não faz |

## Falta / depende do dono
- **20 — Contrato com operadores:** ao vender, o cliente é controlador e a Orbis é operadora dos dados dos clientes dele. Precisa de um contrato/cláusulas (advogado).
- **26 — Identificação do fornecedor** nome, WhatsApp e site já estão em `/fornecedor`. Razão social, CNPJ e endereço aguardam decisão.
- **Encarregado (DPO):** definir quem responde pelos titulares (hoje: o próprio dono, via WhatsApp) e publicar o contato.
- **Agendar o backup** e escolher a cópia externa.
- **Contas anteriores** ao aceite (`aceite_termos_em` nulo): decidir se pedem aceite no próximo login.
- **Recuperação de senha** ainda não existe.

## Risco aceito por ora
- O token fica no `localStorage`: um XSS poderia roubá-lo. Mitigações: CSP restritiva (só scripts do próprio domínio), sem HTML injetado pela aplicação, expiração em 24 h. Evolução possível: cookie `HttpOnly` + proteção CSRF + renovação/revogação de token.

## Não se aplica ainda (entra ao vender)
Preço, assinatura, reembolso, arrependimento, depoimentos (22–25, 28).
