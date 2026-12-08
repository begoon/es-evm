* Bubble sort of a table of fullwords (chapter 8). BXLE steps an index
* register through the table: R6 holds the increment and R7 the limit.
* Each pass swaps neighbours out of order until a pass swaps nothing.
SORT     START 0
         SAVE  (14,12)
         BALR  12,0
         USING *,12
         ST    13,SAVE+4
         LA    13,SAVE
         OPEN  (PRINT,(OUTPUT))
         BAL   10,SHOW            print the table before sorting
         LA    6,4                increment
         LA    7,TABLE+4*(N-2)    last element with a right neighbour
PASS     SR    8,8                no swaps yet
         LA    5,TABLE
COMPARE  L     2,0(,5)
         L     3,4(,5)
         CR    2,3
         BNH   INORDER
         ST    3,0(,5)            swap the pair
         ST    2,4(,5)
         LA    8,1
INORDER  BXLE  5,6,COMPARE
         LTR   8,8
         BNZ   PASS
         BAL   10,SHOW            print the sorted table
         CLOSE (PRINT)
         L     13,SAVE+4
         RETURN (14,12),RC=0
* Format the table into LINE, 7 characters per element.
SHOW     MVC   LINE,BLANKS
         LA    9,LINE
         LA    5,TABLE
         LA    6,4
         LA    7,TABLE+4*(N-1)
FORMAT   L     2,0(,5)
         CVD   2,DWORD
         MVC   0(7,9),PATTERN
         ED    0(7,9),DWORD+5     a minus prints only for negatives
         LA    9,7(,9)
         BXLE  5,6,FORMAT
         PUT   PRINT,LINE
         BR    10
TABLE    DC    F'31,-4,15,9,0,-27,1981,2,100,-1'
N        EQU   (*-TABLE)/4
PRINT    DCB   DDNAME=SYSPRINT,MACRF=(PM),RECFM=FB,LRECL=80
SAVE     DS    18F
DWORD    DS    D
LINE     DS    CL80
BLANKS   DC    CL80' '
PATTERN  DC    X'402020202120',C'-'
         END   SORT
