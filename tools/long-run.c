/* Works out long-run hold'em win rates for all 169 starting hands at 2 to 12 players, separately from the site's own code.
   gcc -O3 -march=native -pthread tools/long-run.c -o /tmp/long-run && /tmp/long-run 1500000 > src/games/holdem/long-run.json */
#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
#include <string.h>
#include <pthread.h>
typedef uint32_t u32; typedef uint64_t u64;
static inline u64 rotl(u64 x,int k){return (x<<k)|(x>>(64-k));}
typedef struct{u64 s[4];}R;
static inline u64 nx(R*r){u64 a=rotl(r->s[1]*5,7)*9,t=r->s[1]<<17;r->s[2]^=r->s[0];r->s[3]^=r->s[1];r->s[1]^=r->s[2];r->s[0]^=r->s[3];r->s[2]^=t;r->s[3]=rotl(r->s[3],45);return a;}
static u64 sm(u64*x){u64 z=(*x+=0x9e3779b97f4a7c15ULL);z=(z^(z>>30))*0xbf58476d1ce4e5b9ULL;z=(z^(z>>27))*0x94d049bb133111ebULL;return z^(z>>31);}
static inline int rnd(R*r,int n){return (int)(((nx(r)>>32)*(u64)n)>>32);}
static inline int hb(u32 m){return 31-__builtin_clz(m);}
static u32 top(u32 m,int k){while(__builtin_popcount(m)>k)m&=m-1;return m;}
static inline int st(u32 m){m=(m<<1)|((m>>12)&1);u32 s=m&(m<<1)&(m<<2)&(m<<3)&(m<<4);return s?hb(s):0;}
/* suits: 4 13-bit masks */
static inline u32 ev(const u32*s){
  u32 a=s[0],b=s[1],c=s[2],d=s[3],any=a|b|c|d;
  for(int i=0;i<4;i++)if(__builtin_popcount(s[i])>=5){int h=st(s[i]);if(h)return 8u<<26|h;
     u32 f4=a&b&c&d;(void)f4; /* quads/full house impossible with 5 suited in 7? full house needs 4 distinct at most -> impossible */
     return 5u<<26|top(s[i],5);}
  u32 four=a&b&c&d; if(four){return 7u<<26|hb(four)<<13|top(any&~four,1);}
  u32 two=(a&b)|(a&c)|(a&d)|(b&c)|(b&d)|(c&d), three=(a&b&c)|(a&b&d)|(a&c&d)|(b&c&d);
  if(three){int t=hb(three);u32 rest=two&~(1u<<t);if(rest)return 6u<<26|t<<13|(1u<<hb(rest));}
  int h=st(any); if(h)return 4u<<26|h;
  if(three){int t=hb(three);return 3u<<26|t<<13|top(any&~three,2);}
  if(two){int p=hb(two);u32 r=two&~(1u<<p);if(r){int q=hb(r);return 2u<<26|p<<17|q<<13|top(any&~(1u<<p)&~(1u<<q),1);}return 1u<<26|p<<13|top(any&~two,3);}
  return top(any,5);
}
static double out[169][13];static int next_=0;static pthread_mutex_t mu=PTHREAD_MUTEX_INITIALIZER;static long N;
static void*work(void*x){for(;;){pthread_mutex_lock(&mu);int j=next_++;pthread_mutex_unlock(&mu);if(j>=169*11)return 0;
  int hand=j/11,n=2+j%11,r=hand/13,c=hand%13;/* row,col 0=A. c>r suited, c<r off */
  int hi=12-(r<c?r:c),lo=12-(r<c?c:r);int c1=hi,c2=(c>r?0:13)+lo; /* suit*13+rank */
  R g;u64 sd=12345+j*7919ULL;for(int i=0;i<4;i++)g.s[i]=sm(&sd);
  int dk[50],k=0;for(int i=0;i<52;i++)if(i!=c1&&i!=c2)dk[k++]=i;
  double w=0;int need=5+2*(n-1);
  for(long t=0;t<N;t++){u32 bd[4]={0};
    for(int i=0;i<need;i++){int q=i+rnd(&g,50-i);int y=dk[q];dk[q]=dk[i];dk[i]=y;}
    for(int i=0;i<5;i++)bd[dk[i]/13]|=1u<<(dk[i]%13);
    u32 s[4];memcpy(s,bd,16);s[c1/13]|=1u<<(c1%13);s[c2/13]|=1u<<(c2%13);u32 me=ev(s);int tie=1,lose=0;
    for(int p=0;p<n-1;p++){int a=dk[5+2*p],b=dk[6+2*p];memcpy(s,bd,16);s[a/13]|=1u<<(a%13);s[b/13]|=1u<<(b%13);u32 o=ev(s);if(o>me){lose=1;break;}if(o==me)tie++;}
    if(!lose)w+=1.0/tie;}
  out[hand][n]=w/N;}}
int main(int ac,char**av){N=atol(av[1]);pthread_t t[2];for(int i=0;i<2;i++)pthread_create(t+i,0,work,0);for(int i=0;i<2;i++)pthread_join(t[i],0);
 printf("[");for(int h=0;h<169;h++){printf("%s[",h?",\n":"");for(int n=2;n<=12;n++)printf("%s%.4f",n>2?",":"",out[h][n]);printf("]");}printf("]\n");}
