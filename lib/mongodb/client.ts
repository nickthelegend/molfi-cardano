import { MongoClient, Db } from 'mongodb';

const uri = process.env.MONGODB_URI || 'mongodb+srv://nickthelegend6969_db_user:zJGcZlvdlZm0dI51@cluster0.cp8qjmt.mongodb.net/?appName=Cluster0';
const dbName = process.env.MONGODB_DB || 'oracle_blitz';

let client: MongoClient | null = null;
let db: Db | null = null;

export async function connectToMongo(): Promise<Db> {
  if (db) return db;

  try {
    client = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
    });

    await client.connect();
    console.log('Connected to MongoDB');

    db = client.db(dbName);
    
    await createIndexes(db);
    
    return db;
  } catch (error) {
    console.error('MongoDB connection error:', error);
    throw error;
  }
}

async function createIndexes(database: Db): Promise<void> {
  const rooms = database.collection('rooms');
  await rooms.createIndex({ roundId: 1 }, { unique: true });
  await rooms.createIndex({ status: 1 });
  await rooms.createIndex({ endTime: 1 });

  const bets = database.collection('bets');
  await bets.createIndex({ roomId: 1 });
  await bets.createIndex({ walletAddress: 1 });
  await bets.createIndex({ timestamp: -1 });

  const users = database.collection('users');
  await users.createIndex({ walletAddress: 1 }, { unique: true });

  const settlements = database.collection('settlements');
  await settlements.createIndex({ roomId: 1 }, { unique: true });

  const jackpot = database.collection('jackpot');
  await jackpot.createIndex({ createdAt: -1 });
}

export function getDb(): Db {
  if (!db) throw new Error('Database not initialized. Call connectToMongo() first.');
  return db;
}

export async function closeMongo(): Promise<void> {
  if (client) {
    await client.close();
    client = null;
    db = null;
    console.log('MongoDB connection closed');
  }
}