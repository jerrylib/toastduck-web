import repeat from "@lib/util/repeat"
import { HttpTypes } from "@medusajs/types"
import { Table } from "@medusajs/ui"

import Divider from "@modules/common/components/divider"
import WriteReview from "@modules/reviews/write-review"
import Item from "@modules/order/components/item"
import SkeletonLineItem from "@modules/skeletons/components/skeleton-line-item"

type ItemsProps = {
  order: HttpTypes.StoreOrder
  reviewedProducts?: string[] | null
}

const Items = ({ order, reviewedProducts }: ItemsProps) => {
  const items = order.items
    ?.slice()
    .sort((a, b) => ((a.created_at ?? "") > (b.created_at ?? "") ? -1 : 1))
  const products = new Set<string>()

  return (
    <div className="flex flex-col">
      <Divider className="!mb-0" />
      <Table>
        <Table.Body data-testid="products-table">
          {items?.length
            ? items.map((item) => {
                const productId = item.product_id
                const first = productId && !products.has(productId)
                if (productId) products.add(productId)
                return (
                  <Item
                    key={item.id}
                    item={item}
                    currencyCode={order.currency_code}
                    review={
                      first && productId && reviewedProducts ? (
                        <WriteReview
                          orderId={order.id}
                          productId={productId}
                          title={item.product_title || item.title}
                          reviewed={reviewedProducts.includes(productId)}
                        />
                      ) : null
                    }
                  />
                )
              })
            : repeat(5).map((i) => {
                return <SkeletonLineItem key={i} />
              })}
        </Table.Body>
      </Table>
    </div>
  )
}

export default Items
