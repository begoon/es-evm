* Greatest common divisor in a subroutine with the standard ОС ЕС
* linkage (chapter 8): R1 points to a parameter list of addresses whose
* last entry has the high bit set, R13 to the caller's save area, R14 is
* the return address and R15 the entry point.
GCDMAIN  START 0
         SAVE  (14,12)
         BALR  12,0
         USING *,12
         ST    13,SAVE+4
         LA    13,SAVE
         OPEN  (PRINT,(OUTPUT))
         LA    5,PAIRS
CALL     MVC   X(8),0(5)          next pair
         LA    1,PARMS
         L     15,=A(GCD)
         BALR  14,15              CALL GCD,(X,Y,RESULT)
         L     2,X
         CVD   2,DWORD
         MVC   OUTX,PATTERN
         ED    OUTX,DWORD+5
         L     2,Y
         CVD   2,DWORD
         MVC   OUTY,PATTERN
         ED    OUTY,DWORD+5
         L     2,RESULT
         CVD   2,DWORD
         MVC   OUTR,PATTERN
         ED    OUTR,DWORD+5
         PUT   PRINT,LINE
         LA    5,8(,5)
         CLC   0(4,5),=F'0'       a zero ends the table
         BNE   CALL
         CLOSE (PRINT)
         L     13,SAVE+4
         RETURN (14,12),RC=0
PARMS    DC    A(X,Y)
         DC    X'80',AL3(RESULT)  high bit marks the last parameter
X        DS    F
Y        DS    F
RESULT   DS    F
PAIRS    DC    F'48,180'
         DC    F'1071,462'
         DC    F'17,5'
         DC    F'1981,0'
         DC    F'0'
PRINT    DCB   DDNAME=SYSPRINT,MACRF=(PM),RECFM=FB,LRECL=80
SAVE     DS    18F
DWORD    DS    D
LINE     DS    0CL80
         DC    C'НОД('
OUTX     DS    CL6
         DC    C','
OUTY     DS    CL6
         DC    C') ='
OUTR     DS    CL6
         DC    CL55' '
PATTERN  DC    X'402020202120'
         LTORG
*
* GCD: Euclid's algorithm with DR, which leaves the remainder in R8.
*
GCD      SAVE  (14,12)
         LR    11,15
         USING GCD,11
         ST    13,GCDSAVE+4
         LA    13,GCDSAVE
         LM    2,4,0(1)           addresses of X, Y and RESULT
         L     5,0(,2)            x
         L     6,0(,3)            y
EUCLID   LTR   6,6
         BZ    FOUND
         LR    8,5
         SRDA  8,32               R8:R9 = x
         DR    8,6                R8 = x mod y
         LR    5,6
         LR    6,8
         B     EUCLID
FOUND    ST    5,0(,4)
         L     13,GCDSAVE+4
         RETURN (14,12),RC=0
GCDSAVE  DS    18F
         END   GCDMAIN
