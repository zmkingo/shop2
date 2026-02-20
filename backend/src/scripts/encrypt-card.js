import { encryptCard } from '../utils/cryptoCard.js';

const plain = process.argv[2];
if (!plain) {
  console.error('Usage: node src/scripts/encrypt-card.js "CARD-XXXX"');
  process.exit(1);
}

console.log(encryptCard(plain));
