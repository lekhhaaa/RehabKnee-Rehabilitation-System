import socket

nodes = [
    "YOUR_MONGODB_NODE_00_00.mongodb.net",
    "YOUR_MONGODB_NODE_00_01.mongodb.net",
    "YOUR_MONGODB_NODE_00_02.mongodb.net"
]

for node in nodes:
    print(f"Checking {node}:27017 ...")
    try:
        s = socket.create_connection((node, 27017), timeout=10)
        print(f"✅ Success connecting to {node}")
        s.close()
    except Exception as e:
        print(f"❌ Failed to connect to {node}: {e}")
