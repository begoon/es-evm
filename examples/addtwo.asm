* Add 17 and 23 and store the result, 40, in RESULT.
ADDTWO   START 0
         BALR  1,0
         USING *,1
         L     0,FIRST
         A     0,SECOND
         ST    0,RESULT
         SR    15,15
         BR    14
FIRST    DC    F'17'
SECOND   DC    F'23'
RESULT   DS    F
         END   ADDTWO
