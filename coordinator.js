require("dotenv").config();
const net = require("net");
const { ethers } = require("ethers");

const participants = [
  { name: "Banco A", host: "127.0.0.1", port: 5001 },
  { name: "Banco B", host: "127.0.0.1", port: 5002 },
];

// ABI ATUALIZADO: recordDecision agora recebe também o amount
const abi = [
  "function recordDecision(string transactionId, uint8 decision, uint256 amount) public",
  "function getDecision(string transactionId) public view returns (uint8)",
  "function records(string) public view returns (string, uint8, uint256, address, uint256)",
];

const provider = new ethers.JsonRpcProvider(process.env.SEPOLIA_RPC_URL);
const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);
const contract = new ethers.Contract(
  process.env.CONTRACT_ADDRESS,
  abi,
  wallet
);

function sendMessage(participant, message) {
  return new Promise((resolve, reject) => {
    const client = new net.Socket();
    client.connect(participant.port, participant.host, () => {
      client.write(JSON.stringify(message));
    });
    client.on("data", (data) => {
      resolve(JSON.parse(data.toString()));
      client.destroy();
    });
    client.on("error", reject);
  });
}

async function run2PC() {
  const transactionId = `tx-${Date.now()}`;
  const amount = 50; // Altere para 150 para testar ABORT (Banco A tem saldo 100)

  console.log(`\nIniciando transação ${transactionId}`);
  console.log(`Transferência: Banco A -> Banco B | Valor: R$${amount}`);

  // FASE 1: PREPARE
  const votes = [];
  for (const p of participants) {
    const response = await sendMessage(p, {
      type: "PREPARE",
      transactionId,
      amount,
    });
    console.log(`[Coordenador] Voto de ${p.name}: ${response.vote}`);
    votes.push(response.vote);
  }

  // DECISÃO
  const decision = votes.every((v) => v === "YES") ? "COMMIT" : "ABORT";
  console.log(`[Coordenador] Decisão final: ${decision}`);

  // FASE 2: COMMIT ou ABORT
  for (const p of participants) {
    await sendMessage(p, {
      type: decision,
      transactionId,
      amount,
    });
  }

  // Registra na blockchain (1 = COMMIT, 2 = ABORT)
  const blockchainDecision = decision === "COMMIT" ? 1 : 2;
  console.log("[Coordenador] Registrando decisão na Sepolia...");

  // CHAMADA ATUALIZADA: passa também o amount em wei (aqui passamos em unidade inteira)
  const tx = await contract.recordDecision(
    transactionId,
    blockchainDecision,
    amount  // valor da transação salvo no contrato
  );
  await tx.wait();

  console.log("[Coordenador] Decisão registrada na blockchain!");
  console.log(`\n========================================`);
  console.log(`ID da Transação : ${transactionId}`);
  console.log(`Decisão         : ${decision} (${blockchainDecision})`);
  console.log(`Hash da TX      : ${tx.hash}`);
  console.log(`========================================\n`);
  console.log("Para consultar o registro, execute:");
  console.log(`cast call $CONTRACT_ADDRESS \\`);
  console.log(`  "records(string)(string,uint8,uint256,address,uint256)" \\`);
  console.log(`  "${transactionId}" \\`);
  console.log(`  --rpc-url $SEPOLIA_RPC_URL`);
}

run2PC().catch(console.error);
