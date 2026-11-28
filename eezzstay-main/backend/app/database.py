import logging
import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from app.config import settings

logger = logging.getLogger(__name__)

client = None
db = None
is_mock_db = False

async def init_db():
    global client, db, is_mock_db
    try:
        # Attempt to connect to real MongoDB with short timeout
        logger.info("Connecting to configured MongoDB...")
        real_client = AsyncIOMotorClient(
            settings.MONGODB_URI,
            serverSelectionTimeoutMS=2000,
            connectTimeoutMS=2000
        )
        # Test connection with ping
        await real_client.admin.command('ping')
        client = real_client
        db = client[settings.DATABASE_NAME]
        is_mock_db = False
        logger.info("Successfully connected to live MongoDB instance.")
    except Exception:
        if not settings.DEMO_MODE:
            logger.error("MongoDB connection failed; refusing to store live data in memory.")
            raise RuntimeError(
                "MongoDB is unavailable. Configure MONGODB_URI before starting the application."
            ) from None

        logger.warning("Demo database unavailable. Using an in-memory database for this demo session.")
        from mongomock_motor import AsyncMongoMockClient
        client = AsyncMongoMockClient()
        db = client[settings.DATABASE_NAME]
        is_mock_db = True
        logger.info("AsyncMongoMockClient in-memory demo database initialized.")

    # Create Indexes for fast lookups
    try:
        await db.users.create_index("email", unique=True)
        await db.hostels.create_index("city")
        await db.hostels.create_index("verification_status")
        await db.bookings.create_index("student_id")
        await db.logistics.create_index("student_id")
        await db.essentials_orders.create_index("student_id")
        await db.journeys.create_index("student_id", unique=True)
        await db.universities.create_index("slug", unique=True)
    except Exception as idx_err:
        logger.warning(f"Index creation notice: {idx_err}")

    return db

async def close_db():
    global client
    if client:
        client.close()
        logger.info("MongoDB client connection closed.")

def get_db():
    global db
    return db

def is_mock_database():
    return is_mock_db
