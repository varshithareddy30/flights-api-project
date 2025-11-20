import sqlite3
conn=sqlite3.connect("flights.db")
cursor=conn.cursor()
cursor.execute("""
               CREATE TABLE IF NOT EXISTS flights(
               id integer primary key autoincrement,
               origin text not null,
               destination text not null,
               departure_time text not null,
               arrival_time text not null,
               price real not null,
               seats_available integer not null)
        """)
cursor.executemany("""
                insert into flights (origin,destination,departure_time,arrival_time,price,seats_available) values (?,?,?,?,?,?)
""",[
    ("Hyderabad","Delhi","2025-11-30 4:20","2025-11-30 6:20",5400,26),
    ("Hyderabad","Goa","2025-10-05 12:28","2025-10-05 13:20",2300,74),
    ("Srinagar","Delhi","2025-12-10 5:14","2025-12-10 7:20",3400,33),
    ("Bagdogra","Hyderabad","2025-12-15 12:10","2025-12-15 14:10",6000,19),
])
conn.commit()
conn.close()
print("Database created and inserted successfully!")