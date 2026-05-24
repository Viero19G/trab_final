# Lab 6 - 2PC + Blockchain Sepolia

## O que foi alterado em relação ao lab original

O Smart Contract `CommitLog.sol` foi **ajustado** para armazenar o `amount` (valor da transação) no `TransactionRecord`. Com isso, o comando `cast call` retorna todos os campos necessários:

```
cast call $CONTRACT_ADDRESS \
  "records(string)(string,uint8,uint256,address,uint256)" \
  "tx-1778196037848" \
  --rpc-url $SEPOLIA_RPC_URL
```

**Retorno:**
```
tx-1778196037848          ← transactionId
1                          ← decision: 1=COMMIT, 2=ABORT
1714421100                 ← timestamp Unix
0xAbCd...1234              ← address do coordenador
50                         ← amount (valor da transação)
```

---

## Passo a passo completo

### PRÉ-REQUISITOS

- Node.js instalado
- Foundry instalado (`curl -L https://foundry.paradigm.xyz | bash && foundryup`)
- Conta MetaMask com **Sepolia ETH** (faucet: https://sepoliafaucet.com)
- Chave de API no Infura ou Alchemy para Sepolia RPC

---

### PASSO 1 — Criar o projeto

```bash
mkdir lab-2pc-foundry
cd lab-2pc-foundry
forge init
npm init -y
npm install ethers dotenv
```

---

### PASSO 2 — Copiar os arquivos

Copie os arquivos deste repositório para a pasta do projeto:

```
lab-2pc-foundry/
├── src/CommitLog.sol          ← Smart contract AJUSTADO
├── script/DeployCommitLog.s.sol
├── coordinator.js             ← Coordenador AJUSTADO
├── bankA.js
├── bankB.js
├── foundry.toml
├── package.json
└── .env
```

---

### PASSO 3 — Configurar o .env

Crie o arquivo `.env` na raiz do projeto:

```env
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/SUA_CHAVE
PRIVATE_KEY=0xSUA_CHAVE_PRIVADA
CONTRACT_ADDRESS=     ← preencher após o deploy
```

**Como obter o RPC URL:**
1. Acesse https://infura.io e crie uma conta
2. Crie um projeto → copie o endpoint Sepolia
3. Ou use Alchemy: https://alchemy.com

---

### PASSO 4 — Compilar e fazer o Deploy

```bash
# Carrega variáveis de ambiente
source .env

# Compila o contrato
forge build

# Faz o deploy na Sepolia
forge script script/DeployCommitLog.s.sol:DeployCommitLog \
  --rpc-url $SEPOLIA_RPC_URL \
  --private-key $PRIVATE_KEY \
  --broadcast \
  --verify
```

**Após o deploy:** copie o endereço do contrato e coloque no `.env`:
```env
CONTRACT_ADDRESS=0xSEU_CONTRATO_AQUI
```

```bash
# Recarrega o .env
source .env
```

---

### PASSO 5 — Executar o Lab (3 terminais)

**Terminal 1 — Banco A:**
```bash
node bankA.js
```

**Terminal 2 — Banco B:**
```bash
node bankB.js
```

**Terminal 3 — Coordenador:**
```bash
node coordinator.js
```

O coordenador vai imprimir no terminal:
```
Iniciando transação tx-1778196037848
Transferência: Banco A -> Banco B | Valor: R$50

[Coordenador] Voto de Banco A: YES
[Coordenador] Voto de Banco B: YES
[Coordenador] Decisão final: COMMIT
[Coordenador] Registrando decisão na Sepolia...
[Coordenador] Decisão registrada na blockchain!

========================================
ID da Transação : tx-1778196037848
Decisão         : COMMIT (1)
Hash da TX      : 0xabc123...
========================================
```

**Anote o `tx-...` e o Hash da TX** — você vai precisar para o formulário!

---

### PASSO 6 — Consultar o registro com cast

```bash
cast call $CONTRACT_ADDRESS \
  "records(string)(string,uint8,uint256,address,uint256)" \
  "tx-1778196037848" \
  --rpc-url $SEPOLIA_RPC_URL
```

**Resultado esperado:**
```
tx-1778196037848
1                    → COMMIT (1) ou ABORT (2)
1714421100           → timestamp Unix
0xAbCd...1234        → endereço do coordenador
50                   → valor da transação
```

**Para converter o timestamp:**
```bash
date -d @1714421100       # Linux
date -r 1714421100        # macOS
```

---

### PASSO 7 — Testar o ABORT

Para forçar um ABORT, altere no `coordinator.js`:
```js
const amount = 150; // Banco A tem apenas 100, vai votar NO
```

Execute novamente e observe que:
- Banco A vota NO
- Decisão = ABORT (valor 2 na blockchain)
- Nenhum saldo é alterado

---

## Interpretação dos valores retornados pelo cast call

| Campo     | Tipo      | Valor | Significado                |
|-----------|-----------|-------|----------------------------|
| string    | string    | tx-..| ID da transação            |
| uint8     | Decision  | 1     | COMMIT                     |
| uint8     | Decision  | 2     | ABORT                      |
| uint256   | timestamp | Unix  | Data/hora do registro      |
| address   | address   | 0x... | Endereço do coordenador    |
| uint256   | amount    | 50    | Valor em R$ da transação   |

---

## Estrutura da modificação

**Antes (lab original):**
```solidity
struct TransactionRecord {
    string transactionId;
    Decision decision;
    uint256 timestamp;
    address coordinator;
    // ← sem amount
}

function recordDecision(string memory transactionId, Decision decision) public { ... }
```

**Depois (ajustado):**
```solidity
struct TransactionRecord {
    string transactionId;
    Decision decision;
    uint256 timestamp;
    address coordinator;
    uint256 amount;        // ← ADICIONADO
}

function recordDecision(string memory transactionId, Decision decision, uint256 amount) public { ... }
```
Print dos terminais rodando o LAB:
<img width="1704" height="918" alt="image" src="https://github.com/user-attachments/assets/2194abcd-6af6-403d-98e4-d39884f5bf5d" />

