* Example 4.35 from the book: y = (a - b*c) / e with a = 1000, b = 5,
* c = 4 and e = 25. The quotient 39 is stored at Y; the remainder 5 is
* left in register 2. Registers after each instruction are shown in
* decimal as in the book. A return to the caller is added at the end.
EXPR     START 0
         BALR  12,0
         USING *,12
         L     2,A                R2 = +1000
         L     5,B                R5 = +5
         M     4,C                R4:R5 = +20
         SR    2,5                R2 = +980
         SRDA  2,32               R2:R3 = +980
         D     2,E                R2 = +5 (remainder), R3 = +39
         ST    3,Y
         SR    15,15
         BR    14
A        DC    F'1E3'             a = 1000
B        DC    F'5'               b = 5
C        DC    F'4'               c = 4
E        DC    F'25'              e = 25
Y        DS    F                  result
         END   EXPR
