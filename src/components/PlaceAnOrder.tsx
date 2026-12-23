// Components
import SplitCtaLink from './ui/SplitCtaLink';
import Container from './Container';
import PlusIcon from './icons/PlusIcon';
import OrderCenterDecoration from './icons/SVG/OrderCenterDecoration';
import OrderLeftDecoration from './icons/SVG/OrderLeftDecoration';

const PlaceAnOrder = () => {
  return (
    <Container>
      <div className="bg-cta-surface w-full rounded-2xl rtl mt-16 lg:mt-24 p-6 lg:p-10 xl:p-16 flex flex-col lg:flex-row items-end gap-x-16 xl:gap-x-44 gap-y-5 relative">
        <div className="flex flex-col lg:flex-row items-start gap-x-16 xl:gap-x-44 gap-y-5">
          <p className="text-white font-iranYekan font-semibold text-2xl lg:text-3xl w-full leading-9 lg:leading-12">
            ایده‌ای برای پروژه دارید یا به همکاری فکر می‌کنید؟ ما آماده‌ایم بشنویم
          </p>
          <p className="text-white font-iranYekan font-light w-full text-justify text-sm sm:text-base leading-7">
            چند خط دربارهٔ نیازتان بنویسید تا سریع بررسی کنیم؛ شفاف جلو می‌ریم، زمان‌بندی و مراحل رو
            روشن می‌کنیم، نسخهٔ اولیه رو زود به دستتون می‌رسونیم و با بازخورد شما سریع‌تر بهترش
            می‌کنیم.
          </p>
        </div>

        <SplitCtaLink
          href="/order-form"
          variant="order"
          label="ثبت سفارش"
          icon={<PlusIcon size="15px" className="sm:w-5 sm:h-5" />}
        />

        <div className="absolute bottom-3 right-96 2xl:right-[500px] hidden xl:block">
          <OrderCenterDecoration />
        </div>

        <div className="absolute top-12 2xl:top-8 left-24 hidden xl:block">
          <OrderLeftDecoration />
        </div>
      </div>
    </Container>
  );
};

export default PlaceAnOrder;
