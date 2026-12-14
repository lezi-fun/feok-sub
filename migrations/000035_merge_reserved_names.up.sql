-- 合并 feok.uk 保留名（NS 名 alpha/bravo/charlie、基础设施、品牌与钓鱼高频词）
UPDATE system_settings
SET setting_value = (
  SELECT string_agg(DISTINCT trim(x), ',' ORDER BY trim(x))
  FROM unnest(string_to_array(setting_value || ',abuse,account,accounts,admin,airdrop,alipay,alpha,amazon,api,app,apple,assets,auth,autoconfig,autodiscover,bank,bbs,beta,bilibili,billing,binance,blog,bonus,bravo,cdn,charlie,checkout,claim,console,crypto,dashboard,demo,dev,dns,dns1,dns2,docs,douyin,exchange,feok,forum,free,ftp,gift,git,github,google,grafana,health,help,hostmaster,huobi,imap,internal,invoice,jd,lezi,lezi-fun,loc,localhost,login,mail,manage,microsoft,moderator,monitor,mx,nloc,noc,nodeloc,nodeloc-official,ns,ns1,ns2,ns3,oauth,official,okx,order,panel,pay,payment,paypal,pop,postmaster,private,prize,prod,prometheus,proxy,qq,rdap,refund,registrar,registry,root,secure,security,security-check,service,shop,signin,signup,smtp,ssh,sso,staff,stage,staging,static,status,store,support,system,taobao,team,test,token,verification,verify,vpn,wallet,webmail,webmaster,wechat,whois,wiki,www,yunamo', ',')) AS x
  WHERE trim(x) <> ''
), updated_at = NOW()
WHERE setting_key = 'subdomain_blacklist';
