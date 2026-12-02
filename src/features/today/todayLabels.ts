import type {TodayBucket} from '../../data/dailyPlans/models'
export const bucketZh:Record<TodayBucket,string>={must:'必须完成',should:'建议完成',main_quest:'主要目标',flex:'灵活安排',routine:'常规',game:'游戏',bonus:'有余力'}
export const executionZh:Record<string,string>={planned:'未开始',started:'进行中',partial:'部分完成',done:'已完成',skipped:'今日跳过',deferred:'已延期',blocked:'受阻',cancelled:'已取消',reopened:'已重新打开'}
