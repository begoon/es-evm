* Add four signed fullwords using indexed addressing. RESULT gets 43.
SUMARRAY START 0
         BALR  1,0
         USING *,1
         SR    0,0                running total
         SR    15,15              byte offset into VALUES
LOOP     A     0,VALUES(15)
         LA    15,4(,15)
         C     15,LIMIT
         BL    LOOP
         ST    0,RESULT
         SR    15,15
         BR    14
VALUES   DC    F'17',F'23',F'-5',F'8'
LIMIT    DC    F'16'              4 times the element count
RESULT   DS    F
         END   SUMARRAY
