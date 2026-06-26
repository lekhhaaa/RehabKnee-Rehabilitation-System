import os
from pymongo import MongoClient
import certifi
import dns.resolver

def test_dns():
    print("Testing DNS resolution for MongoDB Atlas...")
    try:
        # Try to resolve SRV record
        result = dns.resolver.resolve('_mongodb._tcp.YOUR_MONGODB_CLUSTER.mongodb.net', 'SRV')
        for srv in result:
            print(f"Resolved SRV: {srv.target}:{srv.port}")
    except Exception as e:
        print(f"DNS Resolution failed: {e}")

def test_connection():
    uri = "mongodb+srv://YOUR_DB_USER:YOUR_DB_PASSWORD@YOUR_MONGODB_CLUSTER.mongodb.net/YOUR_DB_NAME?retryWrites=true&w=majority"
    print(f"Connecting to: {uri}")
    
    try:
        # Try with certifi
        client = MongoClient(uri, serverSelectionTimeoutMS=5000, tlsCAFile=certifi.where())
        client.admin.command('ping')
        print("✅ Connection with certifi works!")
        return
    except Exception as e:
        print(f"❌ Connection with certifi failed: {e}")

    try:
        # Try without certifi (allow invalid certs for debug)
        client = MongoClient(uri, serverSelectionTimeoutMS=5000, tlsAllowInvalidCertificates=True)
        client.admin.command('ping')
        print("✅ Connection with tlsAllowInvalidCertificates works!")
        return
    except Exception as e:
        print(f"❌ Connection with tlsAllowInvalidCertificates failed: {e}")

if __name__ == "__main__":
    test_dns()
    test_connection()
